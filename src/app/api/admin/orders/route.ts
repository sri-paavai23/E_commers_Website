import { connection, type NextRequest } from "next/server";
import { adminOrdersQuerySchema, buildOrdersFilterQuery } from "@/lib/admin-orders";
import { apiSuccess, handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth/guard";
import { connectToDatabase } from "@/lib/db";
import { Order } from "@/models/Order";
import { serializeOrder } from "@/models/serializers";

export async function GET(request: NextRequest): Promise<Response> {
  await connection();

  try {
    await requireAdminSession();

    const rawParams = Object.fromEntries(request.nextUrl.searchParams.entries());
    const query = adminOrdersQuerySchema.parse(rawParams);

    await connectToDatabase();

    const filter = buildOrdersFilterQuery(query);
    const skip = (query.page - 1) * query.limit;

    const [orders, total] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit).exec(),
      Order.countDocuments(filter),
    ]);

    return apiSuccess({
      orders: orders.map(serializeOrder),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
