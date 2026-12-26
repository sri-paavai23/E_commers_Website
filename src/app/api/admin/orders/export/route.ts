import { connection, NextResponse, type NextRequest } from "next/server";
import { adminOrdersQuerySchema, buildOrdersFilterQuery } from "@/lib/admin-orders";
import { handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth/guard";
import { connectToDatabase } from "@/lib/db";
import { Order } from "@/models/Order";

/**
 * Escapes a single CSV field according to RFC 4180 and neutralizes formula injection
 * (`=`, `+`, `-`, `@`, `\t`, `\r`) so exported spreadsheets open safely in Excel/Sheets.
 */
function toSafeCsvCell(rawValue: string | number): string {
  let str = String(rawValue);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

export async function GET(request: NextRequest): Promise<Response> {
  await connection();

  try {
    await requireAdminSession();

    const rawParams = Object.fromEntries(request.nextUrl.searchParams.entries());
    const query = adminOrdersQuerySchema.parse(rawParams);

    await connectToDatabase();

    const filter = buildOrdersFilterQuery(query);
    const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(5000).lean();

    const headers = [
      "OrderNumber",
      "CreatedAt",
      "Status",
      "CustomerName",
      "Phone",
      "Email",
      "Address",
      "City",
      "Pincode",
      "Items",
      "TotalAmount",
      "CustomerNote",
      "AdminNotes",
    ];

    const rows = orders.map((order) => {
      const itemsSummary = order.items
        .map((item) => `${item.name} x${item.quantity} (@ ${item.price})`)
        .join("; ");

      return [
        order.orderNumber,
        order.createdAt.toISOString(),
        order.status,
        order.customer.name,
        order.customer.phone,
        order.customer.email ?? "",
        order.customer.address,
        order.customer.city,
        order.customer.pincode,
        itemsSummary,
        order.totalAmount.toFixed(2),
        order.note ?? "",
        order.adminNotes ?? "",
      ]
        .map(toSafeCsvCell)
        .join(",");
    });

    const csvContent = `\uFEFF${headers.map(toSafeCsvCell).join(",")}\r\n${rows.join("\r\n")}`;

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="orders-export.csv"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
