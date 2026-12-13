import { useEffect, useState } from "react";
import { Button } from "../ui/Button";
import { Checkbox, Field, Input } from "../ui/Field";
import { Modal } from "../ui/Modal";
import { Skeleton } from "../ui/States";
import { showToast } from "../ui/Toast";
import { api, errorMessage } from "../../lib/api";
import { dayToIso, isoToDay } from "../../lib/format";
import { orderStatus, type OrderStatus } from "../../lib/labels";

export type CleanupResult = { deleted: number; failed: { code: string; message: string }[]; remaining: number };

// Báo kết quả xoá nhiều đơn, dùng chung cho dọn dẹp và xoá các đơn đã chọn
export function toastCleanup(result: CleanupResult) {
  const failed = result.failed.length;
  const more = result.remaining > 0 ? ` Còn ${result.remaining} đơn, chạy lại để xoá tiếp.` : "";
  if (failed === 0) return showToast(`Đã xoá ${result.deleted} đơn.`, { desc: `Kho đã trả lại cho đơn đang giữ hàng.${more}` });
  showToast(`Đã xoá ${result.deleted} đơn, ${failed} đơn chưa xoá được`, {
    type: "error",
    desc: result.failed.slice(0, 3).map((f) => `${f.code}: ${f.message}`).join(" · ") + more,
  });
}

const STATUSES = Object.keys(orderStatus) as OrderStatus[];
const daysAgo = (days: number) => isoToDay(new Date(Date.now() + 7 * 3600_000 - days * 86400_000).toISOString());

// Popup dọn dẹp: chọn trạng thái và ngày, xem trước số đơn rồi mới xoá. Mặc định đơn huỷ, hoàn hàng cũ hơn 30 ngày
export function OrderCleanupModal({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const [statuses, setStatuses] = useState<OrderStatus[]>(["CANCELLED", "RETURNED"]);
  const [day, setDay] = useState(() => daysAgo(30));
  const [preview, setPreview] = useState<{ total: number } | { error: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const before = dayToIso(day);
  const dayError = day && !before ? "Nhập ngày dạng ngày/tháng/năm, ví dụ 01/12/2026." : undefined;

  useEffect(() => {
    if (!open || !before || statuses.length === 0) return setPreview(null);
    setPreview(null);
    const timer = setTimeout(() => {
      api
        .post<{ total: number }>("/orders/cleanup", { statuses, before, dryRun: true })
        .then(setPreview)
        .catch((err) => setPreview({ error: errorMessage(err) }));
    }, 300);
    return () => clearTimeout(timer);
  }, [open, before, statuses]);

  const toggle = (status: OrderStatus, on: boolean) => setStatuses((list) => (on ? [...list, status] : list.filter((s) => s !== status)));
  const total = preview && "total" in preview ? preview.total : 0;

  async function submit() {
    if (!before || total === 0) return;
    setSubmitting(true);
    try {
      toastCleanup(await api.post<CleanupResult>("/orders/cleanup", { statuses, before }));
      onDone();
      onClose();
    } catch (err) {
      showToast("Chưa dọn dẹp được", { type: "error", desc: errorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      locked={submitting}
      title="Dọn dẹp đơn hàng"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>Huỷ</Button>
          <Button variant="danger" onClick={submit} loading={submitting} disabled={total === 0}>
            {total > 0 ? `Xoá ${total} đơn` : "Xoá đơn"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <fieldset className="flex flex-col gap-1" disabled={submitting}>
          <legend className="mb-1 text-sm font-medium">Trạng thái đơn</legend>
          <div className="grid grid-cols-2 gap-x-4">
            {STATUSES.map((status) => (
              <Checkbox key={status} label={orderStatus[status].label} checked={statuses.includes(status)} onChange={(e) => toggle(status, e.target.checked)} />
            ))}
          </div>
        </fieldset>
        <Field label="Tạo trước ngày" hint="Đơn tạo từ ngày này trở đi được giữ lại." error={dayError}>
          <Input value={day} onChange={(e) => setDay(e.target.value)} inputMode="numeric" placeholder="VD: 01/12/2026" disabled={submitting} />
        </Field>
        <div className="min-h-16 rounded-md bg-paper-2 p-3 text-sm" aria-live="polite">
          {statuses.length === 0 || !before ? (
            <span className="text-ink-3">Chọn ít nhất một trạng thái và ngày để xem số đơn.</span>
          ) : preview === null ? (
            <Skeleton className="h-5 w-48" />
          ) : "error" in preview ? (
            <span role="alert" className="text-err">{preview.error}</span>
          ) : preview.total === 0 ? (
            <span className="text-ink-2">Không có đơn nào khớp.</span>
          ) : (
            <span>
              Sẽ xoá hẳn <strong>{preview.total}</strong> đơn cùng dòng hàng và lịch sử. Đơn đang giữ kho được trả hàng về kho. Đơn đã thu tiền sẽ biến mất khỏi báo cáo doanh thu. Không hoàn tác được.
            </span>
          )}
        </div>
      </div>
    </Modal>
  );
}
