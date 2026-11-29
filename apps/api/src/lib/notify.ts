import { env } from "../env.js";
import { OrderStatus, PaymentMethod, type Order } from "../generated/prisma/client.js";

// Báo shop khi khách đặt đơn trên web, để không lỡ đơn lúc không mở CMS.
// Gửi sau khi đơn đã lưu; gửi lỗi chỉ ghi log, không làm hỏng đơn của khách.

const vnd = (n: number) => `${n.toLocaleString("vi-VN")}đ`;

export function newOrderText(order: Pick<Order, "id" | "code" | "status" | "customerName" | "customerPhone" | "address" | "totalVnd" | "depositVnd" | "paymentMethod" | "note">) {
  const payment =
    order.paymentMethod === PaymentMethod.BANK_TRANSFER ? "chuyển khoản" : order.depositVnd > 0 ? `trả khi nhận, cọc ${vnd(order.depositVnd)}` : "trả khi nhận";
  return [
    `${order.status === OrderStatus.PREORDER ? "Đơn đặt chờ" : "Đơn mới"} ${order.code}: ${vnd(order.totalVnd)}, ${payment}`,
    `${order.customerName} · ${order.customerPhone}`,
    order.address,
    order.note && `Ghi chú: ${order.note}`,
    env.CMS_URL && `${env.CMS_URL.replace(/\/$/, "")}/orders/${order.id}`,
  ]
    .filter(Boolean)
    .join("\n");
}

export async function notifyNewOrder(order: Parameters<typeof newOrderText>[0]) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return;
  try {
    const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text: newOrderText(order), disable_web_page_preview: true }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error(`[notify] Telegram trả ${res.status}: ${await res.text()}`);
  } catch (err) {
    console.error("[notify] Không gửi được tin báo đơn mới", err);
  }
}
