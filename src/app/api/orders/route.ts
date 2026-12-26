import mongoose from "mongoose";
import { connection, type NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { connectToDatabase } from "@/lib/db";
import { RateLimitError, ValidationError } from "@/lib/errors";
import { roundCurrency } from "@/lib/format";
import { logger } from "@/lib/logger";
import { notifyOwnerOfNewOrder } from "@/lib/notifications";
import { checkOrderRateLimit, getClientIp } from "@/lib/rate-limit";
import { readSanitizedJson } from "@/lib/request-json";
import { sanitizePlainText } from "@/lib/sanitize";
import { createOrderSchema } from "@/lib/validators/order";
import { Category } from "@/models/Category";
import { getNextOrderNumber } from "@/models/Counter";
import { Order, type OrderDocument } from "@/models/Order";
import { Product } from "@/models/Product";
import { serializeOrder } from "@/models/serializers";

function getEffectiveProductPrice(price: number, offerPrice?: number | null): number {
  if (offerPrice !== null && offerPrice !== undefined && offerPrice < price) {
    return offerPrice;
  }
  return price;
}

export async function POST(request: NextRequest): Promise<Response> {
  await connection();

  try {
    const clientIp = getClientIp(request);
    const rateLimit = await checkOrderRateLimit(clientIp);
    if (!rateLimit.allowed) {
      throw new RateLimitError(
        "Too many order attempts from this address. Please wait a minute and try again."
      );
    }

    const rawBody = await readSanitizedJson(request);
    const parsed = createOrderSchema.parse(rawBody);

    if (parsed.honeypot.trim().length > 0) {
      logger.warn({ ip: clientIp }, "Checkout honeypot triggered");
      throw new ValidationError("Unable to process order submission");
    }

    await connectToDatabase();

    // Idempotency check to prevent duplicate orders on double-click or retry
    const existingOrder = await Order.findOne({
      idempotencyKey: parsed.idempotencyKey,
    }).exec();

    if (existingOrder) {
      return apiSuccess({
        orderNumber: existingOrder.orderNumber,
        totalAmount: existingOrder.totalAmount,
      });
    }

    // Merge any duplicate product IDs while respecting max per-item quantity (50)
    const quantityByProductId = new Map<string, number>();
    for (const item of parsed.items) {
      const current = quantityByProductId.get(item.product) ?? 0;
      const merged = current + item.quantity;
      if (merged > 50) {
        throw new ValidationError(
          "Quantity per item cannot exceed 50 in a single order"
        );
      }
      quantityByProductId.set(item.product, merged);
    }

    const productIds = Array.from(quantityByProductId.keys());
    const products = await Product.find({ _id: { $in: productIds } }).exec();
    const productById = new Map(products.map((p) => [p._id.toString(), p]));

    const categoryIds = Array.from(new Set(products.map((p) => p.category.toString())));
    const activeCategories = await Category.find({
      _id: { $in: categoryIds },
      isActive: true,
    })
      .select("_id")
      .lean();
    const activeCategorySet = new Set(activeCategories.map((c) => c._id.toString()));

    const unavailableMessages: string[] = [];
    const orderItems: Array<{
      product: mongoose.Types.ObjectId;
      name: string;
      price: number;
      quantity: number;
    }> = [];
    let totalMinorUnits = 0;

    for (const [productId, quantity] of quantityByProductId.entries()) {
      const product = productById.get(productId);
      if (!product) {
        unavailableMessages.push("One or more selected products no longer exist");
        continue;
      }

      if (!product.isActive || !activeCategorySet.has(product.category.toString())) {
        unavailableMessages.push(`${product.name} is no longer available`);
        continue;
      }

      if (!product.inStock) {
        unavailableMessages.push(`${product.name} is currently out of stock`);
        continue;
      }

      const unitPrice = roundCurrency(
        getEffectiveProductPrice(product.price, product.offerPrice)
      );
      totalMinorUnits += Math.round(unitPrice * 100) * quantity;

      orderItems.push({
        product: product._id,
        name: product.name,
        price: unitPrice,
        quantity,
      });
    }

    if (unavailableMessages.length > 0) {
      throw new ValidationError(
        unavailableMessages[0] ?? "Some items are unavailable",
        {
          items: unavailableMessages,
        }
      );
    }

    const totalAmount = roundCurrency(totalMinorUnits / 100);

    let createdOrder: OrderDocument | null = null;
    const session = await mongoose.startSession();

    try {
      await session.withTransaction(async () => {
        const racedOrder = await Order.findOne({
          idempotencyKey: parsed.idempotencyKey,
        })
          .session(session)
          .exec();

        if (racedOrder) {
          createdOrder = racedOrder;
          return;
        }

        const orderNumber = await getNextOrderNumber("order", session);
        const docs = await Order.create(
          [
            {
              orderNumber,
              customer: {
                name: sanitizePlainText(parsed.customer.name),
                phone: sanitizePlainText(parsed.customer.phone),
                email: sanitizePlainText(parsed.customer.email),
                address: sanitizePlainText(parsed.customer.address),
                city: sanitizePlainText(parsed.customer.city),
                pincode: sanitizePlainText(parsed.customer.pincode),
              },
              note: sanitizePlainText(parsed.note),
              items: orderItems,
              totalAmount,
              status: "NEW",
              idempotencyKey: parsed.idempotencyKey,
            },
          ],
          { session }
        );

        createdOrder = docs[0] ?? null;
      });
    } finally {
      await session.endSession();
    }

    if (!createdOrder) {
      throw new Error("Order creation did not yield a document");
    }

    const orderDto = serializeOrder(createdOrder);

    // Owner notification failure must never fail the placed order
    await notifyOwnerOfNewOrder(orderDto);

    return apiSuccess(
      {
        orderNumber: orderDto.orderNumber,
        totalAmount: orderDto.totalAmount,
      },
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}
