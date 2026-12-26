import { OrdersManager } from "@/components/admin/OrdersManager";
import { requireAdminPageSession } from "@/lib/auth/guard";
import { connectToDatabase } from "@/lib/db";
import { Order } from "@/models/Order";
import { serializeOrder } from "@/models/serializers";

const INITIAL_LIMIT = 10;

export default async function AdminOrdersPage() {
  await requireAdminPageSession();
  await connectToDatabase();

  const [orders, totalOrders] = await Promise.all([
    Order.find({}).sort({ createdAt: -1 }).limit(INITIAL_LIMIT).exec(),
    Order.countDocuments({}),
  ]);

  return (
    <OrdersManager
      initialOrders={orders.map(serializeOrder)}
      initialPagination={{
        page: 1,
        limit: INITIAL_LIMIT,
        total: totalOrders,
        totalPages: Math.max(1, Math.ceil(totalOrders / INITIAL_LIMIT)),
      }}
    />
  );
}
