import { api } from "./api";
import type { SalesChannel } from "./labels";

// Cùng dạng với GET /reports/profit ở apps/api/src/modules/admin/admin.finance.ts
type Money = { revenueVnd: number; costVnd: number; grossProfitVnd: number };
// Cùng dạng với apps/api/src/lib/break-even.ts. null khi báo cáo đang lọc theo dòng sản phẩm hoặc kênh
export type BreakEven = {
  fixedCostVnd: number;
  contributionVnd: number;
  contributionPct: number | null;
  breakEvenRevenueVnd: number | null;
  revenueGapVnd: number | null;
  progressPct: number | null;
};
export type MonthRow = Money & {
  month: string;
  orders: number;
  platformFeeVnd: number;
  shippingVnd: number;
  shippingCostVnd: number;
  expensesVnd: number;
  batchOtherVnd: number;
  collectedVnd: number;
  // Đơn huỷ, hoàn hàng: tiền shop giữ lại (cọc, ship khách chịu) và ship thực trả + phí sàn bị mất
  voidOrders: number;
  keptVnd: number;
  lostVnd: number;
  // Giá vốn hàng tặng trong tháng (Kiểm kho > Hàng tặng), trừ vào lợi nhuận ròng
  giftVnd: number;
  netProfitVnd: number;
  batchOtherPct: number | null;
  breakEven: BreakEven | null;
};
export type ProfitReport = {
  from: string;
  to: string;
  includesSharedCosts: boolean;
  total: MonthRow & { grossMarginPct: number | null };
  months: MonthRow[];
  channels: { channel: SalesChannel; orders: number; revenueVnd: number; platformFeeVnd: number }[];
  categories: (Money & { id: string | null; name: string; quantity: number })[];
  topProducts: (Money & { name: string; quantity: number })[];
  expenses: { category: string; amountVnd: number }[];
  itemsMissingCost: number;
};

export type Expense = { id: string; spentAt: string; category: string; amountVnd: number; note: string | null };

// Tháng dạng YYYY-MM theo giờ máy (người dùng ở Việt Nam)
export function monthOf(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}
export function addMonths(month: string, delta: number) {
  const [y, m] = month.split("-").map(Number);
  return monthOf(new Date(y, m - 1 + delta, 1));
}
export const monthLabel = (month: string) => {
  const [y, m] = month.split("-");
  return `T${Number(m)}/${y.slice(2)}`;
};
export function monthOptions(count = 24) {
  const now = monthOf(new Date());
  return Array.from({ length: count }, (_, i) => {
    const value = addMonths(now, -i);
    const [y, m] = value.split("-");
    return { value, label: `Tháng ${Number(m)}/${y}` };
  });
}

export const loadProfit = (q: { from: string; to: string; categoryId?: string; channel?: string }) => {
  const params = new URLSearchParams({ from: q.from, to: q.to });
  if (q.categoryId) params.set("categoryId", q.categoryId);
  if (q.channel) params.set("channel", q.channel);
  return api.get<ProfitReport>(`/reports/profit?${params}`);
};
// Tải danh sách đơn trong khoảng tháng ra file CSV (mở được bằng Excel)
export async function downloadOrdersCsv(q: { from: string; to: string; channel?: string }) {
  const params = new URLSearchParams({ from: q.from, to: q.to });
  if (q.channel) params.set("channel", q.channel);
  const bytes = await api.download(`/reports/orders.csv?${params}`);
  saveFile(new Blob([bytes], { type: "text/csv;charset=utf-8" }), `don-hang-${q.from}-${q.to}.csv`);
}

// Bảng lợi nhuận theo tháng đang xem ra CSV, dựng ngay ở trình duyệt
export function downloadProfitCsv(report: ProfitReport) {
  const head = ["Tháng", "Đơn", "Doanh thu", "Giá vốn", "Lợi nhuận gộp", "Phí sàn", "Ship thu khách", "Ship thực trả", "Chi phí phát sinh", "Chi phí khác đợt nhập", "Hàng tặng", "Đơn huỷ, hoàn", "Tiền giữ lại", "Tiền mất", "Lợi nhuận ròng", "Tiền đã thu"];
  const row = (label: string, m: MonthRow) => [label, m.orders, m.revenueVnd, m.costVnd, m.grossProfitVnd, m.platformFeeVnd, m.shippingVnd, m.shippingCostVnd, m.expensesVnd, m.batchOtherVnd, m.giftVnd, m.voidOrders, m.keptVnd, m.lostVnd, m.netProfitVnd, m.collectedVnd];
  const rows = [head, ...report.months.map((m) => row(m.month, m)), row("Tổng", report.total)];
  const csv = "﻿" + rows.map((r) => r.map((c) => (/[",\n]/.test(String(c)) ? `"${String(c).replace(/"/g, '""')}"` : String(c))).join(",")).join("\r\n");
  saveFile(new Blob([csv], { type: "text/csv;charset=utf-8" }), `loi-nhuan-${report.from}-${report.to}.csv`);
}

function saveFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const pct = (value: number | null) => (value === null ? "–" : `${value.toLocaleString("vi-VN")}%`);
