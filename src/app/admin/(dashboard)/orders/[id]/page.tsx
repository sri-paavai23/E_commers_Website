import { notFound } from "next/navigation";
import { OrderDetailManager } from "@/components/admin/OrderDetailManager";
import { requireAdminPageSession } from "@/lib/auth/guard";
import { connectToDatabase } from "@/lib/db";
import { objectIdSchema } from "@/lib/validators/common";
import { Order } from "@/models/Order";
import { serializeOrder } from "@/models/serializers";

interface AdminOrderDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminOrderDetailPage({
  params,
}: AdminOrderDetailPageProps) {
  await requireAdminPageSession();
  const { id } = await params;

  const parsedId = objectIdSchema.safeParse(id);
  if (!parsedId.success) {
    notFound();
  }

  await connectToDatabase();
  const order = await Order.findById(parsedId.data).exec();
  if (!order) {
    notFound();
  }

  return <OrderDetailManager initialOrder={serializeOrder(order)} />;
}
