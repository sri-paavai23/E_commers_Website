import { connection, type NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { requireAdminMutation, requireAdminSession } from "@/lib/auth/guard";
import { connectToDatabase } from "@/lib/db";
import { NotFoundError } from "@/lib/errors";
import { readSanitizedJson } from "@/lib/request-json";
import { sanitizePlainText } from "@/lib/sanitize";
import { objectIdSchema } from "@/lib/validators/common";
import { updateOrderAdminSchema } from "@/lib/validators/order";
import { Order } from "@/models/Order";
import { serializeOrder } from "@/models/serializers";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  _request: NextRequest,
  context: RouteContext
): Promise<Response> {
  await connection();

  try {
    await requireAdminSession();
    const { id } = await context.params;
    const orderId = objectIdSchema.parse(id);

    await connectToDatabase();

    const order = await Order.findById(orderId).exec();
    if (!order) {
      throw new NotFoundError("Order not found");
    }

    return apiSuccess({ order: serializeOrder(order) });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: NextRequest,
  context: RouteContext
): Promise<Response> {
  await connection();

  try {
    await requireAdminMutation(request);
    const { id } = await context.params;
    const orderId = objectIdSchema.parse(id);

    const body = await readSanitizedJson(request);
    const parsed = updateOrderAdminSchema.parse(body);
    await connectToDatabase();

    const updateFields: Record<string, unknown> = {};
    if (parsed.status !== undefined) {
      updateFields.status = parsed.status;
    }
    if (parsed.adminNotes !== undefined) {
      updateFields.adminNotes = sanitizePlainText(parsed.adminNotes);
    }

    const updated = await Order.findByIdAndUpdate(
      orderId,
      { $set: updateFields },
      { new: true, runValidators: true }
    ).exec();

    if (!updated) {
      throw new NotFoundError("Order not found");
    }

    return apiSuccess({ order: serializeOrder(updated) });
  } catch (error) {
    return handleApiError(error);
  }
}
