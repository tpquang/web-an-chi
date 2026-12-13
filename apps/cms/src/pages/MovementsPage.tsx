import { Link } from "react-router-dom";
import { RowActions, confirmDelete } from "../components/RowActions";
import { DataTable, PageHeader, Pagination, td, tdMoney, th } from "../components/ui/Page";
import { Select } from "../components/ui/Select";
import { EmptyState, ErrorState, TableSkeleton, Tag } from "../components/ui/States";
import { api } from "../lib/api";
import { formatDateTime, formatVnd } from "../lib/format";
import { manualMovements, movementType } from "../lib/inventory";
import { useAuth } from "../lib/auth";
import { options } from "../lib/labels";
import { useLoad } from "../lib/use-load";
import { useQueryState } from "../lib/use-query-state";
import { ExcelButtons } from "../components/ExcelDialog";

type Movement = {
  id: string;
  type: keyof typeof movementType;
  quantity: number;
  unitCostVnd: number;
  note: string | null;
  createdAt: string;
  material: { name: string; unit: string } | null;
  product: { name: string } | null;
  batch: { id: string; name: string } | null;
  orderId: string | null;
  packRunId: string | null;
};

const deletable = (m: Movement) => manualMovements.includes(m.type) && !m.orderId && !m.batch && !m.packRunId;

// Sổ kho: mọi lần tăng, giảm nguyên liệu và thành phẩm, mới nhất trước
export function MovementsPage() {
  const query = useQueryState(["type"] as const);
  const { state, slow, reload } = useLoad(() => api.list<Movement>(`/movements?${query.toQuery({ limit: 30 })}`), [query.toQuery()]);
  const canDelete = useAuth().can("inventory", "delete");

  async function remove(m: Movement) {
    const name = m.material?.name ?? m.product?.name ?? "hàng đã xoá";
    const desc = `Xoá dòng ${movementType[m.type].label.toLowerCase()} ${m.quantity > 0 ? "+" : ""}${m.quantity} của "${name}". Kho được trả ngược ${-m.quantity > 0 ? "+" : ""}${-m.quantity}.`;
    if (await confirmDelete({ what: "dòng sổ kho", name, desc, path: `/movements/${m.id}` })) reload();
  }

  return (
    <>
      <PageHeader title="Sổ kho" desc="Ghi lại mọi lần nhập, hao hụt, đóng gói và điều chỉnh. Số dương là tăng, số âm là giảm." actions={<ExcelButtons path="movements" title="sổ kho" module="inventory" importable={false} />} />
      <div className="mb-4 sm:w-60">
        <Select ariaLabel="Lọc theo loại" value={query.values.type} onChange={(type) => query.set({ type })} options={[{ value: "", label: "Mọi loại" }, ...options(movementType)]} />
      </div>
      {state.status === "loading" && <div className={slow ? "" : "invisible"}><TableSkeleton /></div>}
      {state.status === "error" && <ErrorState title="Chưa tải được sổ kho" desc={state.error} onRetry={reload} />}
      {state.status === "ready" && state.data.data.length === 0 && <EmptyState title="Sổ kho chưa có dòng nào." desc="Nhập kho một đợt nhập hàng để bắt đầu." />}
      {state.status === "ready" && state.data.data.length > 0 && (
        <>
          <DataTable head={<tr><th className={th}>Thời gian</th><th className={th}>Loại</th><th className={th}>Hàng</th><th className={`${th} text-right`}>Số lượng</th><th className={`${th} text-right`}>Đơn giá vốn</th><th className={th}>Ghi chú</th>{canDelete && <th className={th}><span className="sr-only">Thao tác</span></th>}</tr>}>
            {state.data.data.map((m) => (
              <tr key={m.id}>
                <td className={`${td} whitespace-nowrap`}>{formatDateTime(m.createdAt)}</td>
                <td className={td}><Tag tone={movementType[m.type].tone}>{movementType[m.type].label}</Tag></td>
                <td className={td}>{m.material?.name ?? m.product?.name ?? "Đã xoá"}{m.product && <span className="block text-[13px] text-ink-3">Thành phẩm</span>}</td>
                <td className={`${tdMoney} ${m.quantity < 0 ? "text-err" : "text-ok"}`}>{m.quantity > 0 ? "+" : ""}{m.quantity.toLocaleString("vi-VN")} {m.material?.unit ?? ""}</td>
                <td className={tdMoney}>{formatVnd(m.unitCostVnd)}</td>
                <td className={td}>{m.batch ? <Link to={`/business/${m.batch.id}`} className="hover:text-wood">{m.note}</Link> : m.note}</td>
                {canDelete && <td className={td}>{deletable(m) && <RowActions name={`dòng ${movementType[m.type].label.toLowerCase()}`} onDelete={() => remove(m)} />}</td>}
              </tr>
            ))}
          </DataTable>
          <Pagination page={query.page} totalPages={state.data.meta.totalPages} onPage={(page) => query.set({ page })} />
        </>
      )}
    </>
  );
}
