"use server";

import { redirect } from "next/navigation";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export interface CheckoutActionState {
  error: string | null;
}

interface SubmittedItem {
  productId: string;
  quantity: number;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function placeOrderAction(
  _prevState: CheckoutActionState,
  formData: FormData
): Promise<CheckoutActionState> {
  const customerName = String(formData.get("customerName") ?? "").trim();
  const customerPhone = String(formData.get("customerPhone") ?? "").trim();
  const customerAddress = String(formData.get("customerAddress") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim();
  const rawItems = String(formData.get("items") ?? "[]");

  if (customerName.length < 2 || customerName.length > 100) {
    return { error: "Please enter your full name (2 to 100 characters)." };
  }
  if (customerPhone.length < 6 || customerPhone.length > 20) {
    return { error: "Please enter a valid phone number." };
  }
  if (customerAddress.length < 5 || customerAddress.length > 300) {
    return { error: "Please enter your delivery address." };
  }
  if (note.length > 500) {
    return { error: "Note cannot be longer than 500 characters." };
  }

  let parsedItems: SubmittedItem[];
  try {
    const rawParsed: unknown = JSON.parse(rawItems);
    if (!Array.isArray(rawParsed) || rawParsed.length === 0) {
      return { error: "Your cart is empty." };
    }
    parsedItems = rawParsed.map((item) => {
      if (
        typeof item !== "object" ||
        item === null ||
        typeof (item as SubmittedItem).productId !== "string" ||
        !UUID_REGEX.test((item as SubmittedItem).productId) ||
        typeof (item as SubmittedItem).quantity !== "number" ||
        !Number.isInteger((item as SubmittedItem).quantity) ||
        (item as SubmittedItem).quantity < 1 ||
        (item as SubmittedItem).quantity > 50
      ) {
        throw new Error("Invalid cart item");
      }
      return {
        productId: (item as SubmittedItem).productId,
        quantity: (item as SubmittedItem).quantity,
      };
    });
  } catch {
    return { error: "Your cart contains invalid items. Please clear and retry." };
  }

  let orderNumber: string | null = null;
  let totalAmount: number | null = null;

  try {
    const supabaseAdmin = createAdminSupabaseClient();
    const rpcItems = parsedItems.map((item) => ({
      product_id: item.productId,
      quantity: item.quantity,
    }));

    const { data, error } = await supabaseAdmin.rpc("create_order", {
      p_customer_name: customerName,
      p_customer_phone: customerPhone,
      p_customer_address: customerAddress,
      p_note: note,
      p_items: rpcItems,
    });

    if (error) {
      return { error: error.message || "Could not place order. Please try again." };
    }

    const row = Array.isArray(data) ? data[0] : null;
    if (!row?.order_number) {
      return { error: "Could not place order. Please try again." };
    }

    orderNumber = row.order_number;
    totalAmount = Number(row.total_amount);
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Failed to submit order.",
    };
  }

  const params = new URLSearchParams({
    order: orderNumber,
    total: String(totalAmount),
  });
  redirect(`/order-success?${params.toString()}`);
}
