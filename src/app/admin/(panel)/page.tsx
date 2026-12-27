import { updateOrderStatusAction } from "@/app/admin/(panel)/actions";
import { formatPrice } from "@/lib/format";
import { requireAdmin } from "@/lib/supabase/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  await requireAdmin();

  const supabase = await createServerSupabaseClient();
  const { data: orders, error } = await supabase
    .from("orders")
    .select("*, order_items(*)")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to load orders: ${error.message}`);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-zinc-900">Orders</h1>
        <p className="text-sm text-zinc-500">
          Review customer orders and mark them Pending or Completed.
        </p>
      </div>

      {!orders || orders.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-300 bg-white p-8 text-center text-sm text-zinc-500">
          No orders yet.
        </p>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const nextStatus = order.status === "Pending" ? "Completed" : "Pending";

            return (
              <div
                key={order.id}
                className="space-y-4 rounded-xl border border-zinc-200 bg-white p-5 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-3">
                  <div>
                    <span className="font-mono text-sm font-bold text-zinc-900">
                      {order.order_number}
                    </span>
                    <span className="ml-3 text-xs text-zinc-500">
                      {new Date(order.created_at).toLocaleString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        order.status === "Completed"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {order.status}
                    </span>

                    <form action={updateOrderStatusAction}>
                      <input type="hidden" name="orderId" value={order.id} />
                      <input type="hidden" name="status" value={nextStatus} />
                      <button
                        type="submit"
                        className="rounded-lg border border-zinc-300 px-3 py-1 text-xs font-medium text-zinc-800 hover:bg-zinc-50"
                      >
                        Mark {nextStatus}
                      </button>
                    </form>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 text-sm md:grid-cols-2">
                  <div className="space-y-1">
                    <p className="font-semibold text-zinc-900">{order.customer_name}</p>
                    <p className="text-zinc-600">{order.customer_phone}</p>
                    <p className="text-zinc-600">{order.customer_address}</p>
                    {order.note ? (
                      <p className="pt-1 text-xs text-zinc-500">Note: {order.note}</p>
                    ) : null}
                  </div>

                  <div className="space-y-2">
                    <ul className="space-y-1 text-zinc-700">
                      {order.order_items.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-2"
                        >
                          <span>
                            {item.product_name} &times; {item.quantity}
                          </span>
                          <span className="font-medium">
                            {formatPrice(Number(item.unit_price) * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="flex items-center justify-between border-t border-zinc-100 pt-2 font-bold text-zinc-900">
                      <span>Total</span>
                      <span>{formatPrice(Number(order.total_amount))}</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
