import { Resend } from "resend";
import { getPublicEnv, getServerEnv } from "@/lib/env";
import { formatPrice } from "@/lib/format";
import { logger } from "@/lib/logger";
import type { OrderDTO } from "@/types/store";

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Builds a pre-filled WhatsApp click-to-chat URL if NEXT_PUBLIC_WHATSAPP_NUMBER is configured.
 */
export function buildOrderWhatsAppLink(
  orderNumber: string,
  totalAmount: number
): string | null {
  const { NEXT_PUBLIC_WHATSAPP_NUMBER, NEXT_PUBLIC_SHOP_NAME } = getPublicEnv();
  if (!NEXT_PUBLIC_WHATSAPP_NUMBER) {
    return null;
  }

  const message = `Hello ${NEXT_PUBLIC_SHOP_NAME}, I just placed order ${orderNumber} (Total: ${formatPrice(totalAmount)}). Please confirm when ready.`;
  return `https://wa.me/${NEXT_PUBLIC_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

/**
 * Notifies the shop owner of a newly placed order via Resend (when configured).
 * Notification failures are logged and swallowed so they never fail a valid order.
 */
export async function notifyOwnerOfNewOrder(order: OrderDTO): Promise<void> {
  try {
    const env = getServerEnv();
    const { NEXT_PUBLIC_SHOP_NAME } = getPublicEnv();

    if (!env.RESEND_API_KEY) {
      logger.info(
        { orderNumber: order.orderNumber },
        "Order placed (Resend email notification skipped: RESEND_API_KEY not configured)"
      );
      return;
    }

    const resend = new Resend(env.RESEND_API_KEY);
    const recipient = env.OWNER_NOTIFICATION_EMAIL ?? env.ADMIN_EMAIL;
    const fromAddress = env.RESEND_FROM_EMAIL ?? "onboarding@resend.dev";

    const itemsRows = order.items
      .map(
        (item) =>
          `<li>${escapeHtml(item.name)} &times; ${item.quantity} &mdash; ${escapeHtml(formatPrice(item.price * item.quantity))}</li>`
      )
      .join("");

    const html = `
      <div style="font-family: sans-serif; line-height: 1.5; color: #18181b;">
        <h2>New Order Received: ${escapeHtml(order.orderNumber)}</h2>
        <p><strong>Customer:</strong> ${escapeHtml(order.customer.name)} (${escapeHtml(order.customer.phone)})</p>
        ${order.customer.email ? `<p><strong>Email:</strong> ${escapeHtml(order.customer.email)}</p>` : ""}
        <p><strong>Delivery Address:</strong> ${escapeHtml(order.customer.address)}, ${escapeHtml(order.customer.city)} - ${escapeHtml(order.customer.pincode)}</p>
        ${order.note ? `<p><strong>Note:</strong> ${escapeHtml(order.note)}</p>` : ""}
        <h3>Items</h3>
        <ul>${itemsRows}</ul>
        <p><strong>Total Amount:</strong> ${escapeHtml(formatPrice(order.totalAmount))}</p>
      </div>
    `;

    const { error } = await resend.emails.send({
      from: `${NEXT_PUBLIC_SHOP_NAME} <${fromAddress}>`,
      to: [recipient],
      subject: `[${NEXT_PUBLIC_SHOP_NAME}] New Order ${order.orderNumber} (${formatPrice(order.totalAmount)})`,
      html,
    });

    if (error) {
      logger.error(
        { orderNumber: order.orderNumber, error },
        "Failed to send owner order notification via Resend"
      );
    }
  } catch (error) {
    logger.error(
      { err: error, orderNumber: order.orderNumber },
      "Owner order notification threw an unexpected error"
    );
  }
}
