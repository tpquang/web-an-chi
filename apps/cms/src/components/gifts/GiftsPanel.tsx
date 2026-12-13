import { useState, type ReactNode } from "react";
import { PlusIcon } from "../icons";
import { RowActions, confirmDelete } from "../RowActions";
import { Button } from "../ui/Button";
import { DataTable, PageHeader, td, tdMoney, th } from "../ui/Page";
import { EmptyState, ErrorState, TableSkeleton } from "../ui/States";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { monthLabel } from "../../lib/finance";
import { formatDate, formatVnd } from "../../lib/format";
import { formatQty, loadMaterials } from "../../lib/inventory";
import type { ProductRow } from "../../lib/types";
import { useLoad } from "../../lib/use-load";
import { GiftFormModal, type GiftStock } from "./GiftFormModal";
import { ExcelButtons } from "../ExcelDialog";

type Gift = {
  id: string;
  recipient: string;
  note: string | null;
  givenAt: string;
  costVnd: number;
  staffName: string | null;
  items: { name: string; unit: string | null; quantity: number; costVnd: number }[];
};
type GiftList = { data: Gift[]; meta: { totalVnd: number; byMonth: { month: string; costVnd: number }[] } };

// Kiểm kho > Hàng tặng: xuất hàng tặng trừ kho, ghi chi phí theo giá vốn lúc tặng
export function GiftsPanel({ tabs }: { tabs: ReactNode }) {
  const { can } = useAuth();
  const editable = can("inventory", "edit");
  const canDelete = can("inventory", "delete");
  const [adding, setAdding] = useState(false);
  // Danh sách kèm meta tổng tiền nên đọc cả body như danh sách phân trang
  const gifts = useLoad(() => api.list<Gift>("/gifts") as unknown as Promise<GiftList>, []);
  const stock = useLoad(async (): Promise<GiftStock[]> => {
    const [materials, products] = await Promise.all([loadMaterials(), api.list<ProductRow & { type: string; unitCostVnd: number | null }>("/products?limit=100")]);
    return [
      ...materials.map((m) => ({ key: `material:${m.id}`, kind: "material" as const, id: m.id, name: m.name, unit: m.unit, stock: m.stock, unitCostVnd: m.avgCostVnd })),
      ...products.data
        .filter((p) => p.type !== "CUSTOM")
        .map((p) => ({ key: `product:${p.id}`, kind: "product" as const, id: p.id, name: p.name, unit: "sp", stock: p.stock, unitCostVnd: p.unitCostVnd ?? 0 })),
    ].sort((a, b) => a.name.localeCompare(b.name, "vi"));
  }, []);

  async function remove(g: Gift) {
    const desc = `Xoá lần tặng "${g.recipient}" ngày ${formatDate(g.givenAt)}. Các món được cộng lại vào kho, chi phí ${formatVnd(g.costVnd)} bỏ khỏi báo cáo lợi nhuận.`;
    if (await confirmDelete({ what: "lần tặng", name: g.recipient, desc, path: `/gifts/${g.id}` })) {
      gifts.reload();
      stock.reload();
    }
  }

  return (
    <>
      <PageHeader
        title="Kiểm kho"
        desc="Hàng tặng khách quen, đối tác, sự kiện: kho trừ ngay, chi phí bằng giá vốn lúc tặng và trừ vào lợi nhuận tháng tặng."
        actions={
          <>
            <ExcelButtons path="gifts" title="hàng tặng" module="inventory" importable={false} />
            {editable && <Button onClick={() => setAdding(true)} disabled={stock.state.status !== "ready"}><PlusIcon size={18} /> Ghi hàng tặng</Button>}
          </>
        }
      />
      {tabs}
      {gifts.state.status === "loading" && <div className={gifts.slow ? "" : "invisible"}><TableSkeleton rows={4} /></div>}
      {gifts.state.status === "error" && <ErrorState title="Chưa tải được hàng tặng" desc={gifts.state.error} onRetry={gifts.reload} />}
      {gifts.state.status === "ready" && gifts.state.data.data.length === 0 && (
        <EmptyState title="Chưa ghi lần tặng nào." desc="Mỗi lần tặng hàng, ghi lại để kho khớp và biết đã tặng hết bao nhiêu tiền." />
      )}
      {gifts.state.status === "ready" && gifts.state.data.data.length > 0 && (
        <>
          <div className="mb-4 flex flex-wrap items-baseline gap-x-6 gap-y-1 text-sm">
            <span>Tổng chi phí hàng tặng: <strong className="text-base">{formatVnd(gifts.state.data.meta.totalVnd)}</strong></span>
            {gifts.state.data.meta.byMonth.slice(0, 6).map((m) => (
              <span key={m.month} className="text-ink-2">{monthLabel(m.month)}: {formatVnd(m.costVnd)}</span>
            ))}
          </div>
          <DataTable
            head={
              <tr>
                <th className={th}>Ngày</th>
                <th className={th}>Người nhận, dịp</th>
                <th className={th}>Món</th>
                <th className={`${th} text-right`}>Chi phí</th>
                {canDelete && <th className={th}><span className="sr-only">Thao tác</span></th>}
              </tr>
            }
          >
            {gifts.state.data.data.map((g) => (
              <tr key={g.id}>
                <td className={`${td} whitespace-nowrap`}>{formatDate(g.givenAt)}</td>
                <td className={td}>
                  {g.recipient}
                  {(g.note || g.staffName) && <span className="block text-[13px] text-ink-3">{[g.note, g.staffName && `Ghi: ${g.staffName}`].filter(Boolean).join(" · ")}</span>}
                </td>
                <td className={td}>
                  {g.items.map((item, i) => (
                    <span key={i} className="block">{item.name} × {formatQty(item.quantity, item.unit ?? "sp")}</span>
                  ))}
                </td>
                <td className={tdMoney}>{formatVnd(g.costVnd)}</td>
                {canDelete && <td className={td}><RowActions name={`lần tặng ${g.recipient}`} onDelete={() => remove(g)} /></td>}
              </tr>
            ))}
          </DataTable>
        </>
      )}
      {adding && stock.state.status === "ready" && (
        <GiftFormModal
          stock={stock.state.data}
          onClose={() => setAdding(false)}
          onSaved={() => {
            gifts.reload();
            stock.reload();
          }}
        />
      )}
    </>
  );
}
