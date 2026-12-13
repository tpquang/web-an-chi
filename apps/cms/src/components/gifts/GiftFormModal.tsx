import { useState, type FormEvent } from "react";
import { PlusIcon, TrashIcon } from "../icons";
import { Button, IconButton } from "../ui/Button";
import { Field, Input, NumberInput, Textarea } from "../ui/Field";
import { Modal } from "../ui/Modal";
import { Select } from "../ui/Select";
import { showToast } from "../ui/Toast";
import { api } from "../../lib/api";
import { dayToIso, formatVnd, todayDay } from "../../lib/format";
import { formatQty } from "../../lib/inventory";
import { useSubmit } from "../../lib/use-submit";

// Món tặng chọn được: nguyên liệu và thành phẩm có tồn kho riêng
export type GiftStock = { key: string; kind: "material" | "product"; id: string; name: string; unit: string; stock: number; unitCostVnd: number };

type Line = { key: string; quantity: number | null };

export function GiftFormModal({ stock, onClose, onSaved }: { stock: GiftStock[]; onClose: () => void; onSaved: () => void }) {
  const [recipient, setRecipient] = useState("");
  const [day, setDay] = useState(todayDay);
  const [note, setNote] = useState("");
  const [lines, setLines] = useState<Line[]>([{ key: "", quantity: 1 }]);
  const { submitting, errors, setErrors, run } = useSubmit();
  const byKey = new Map(stock.map((s) => [s.key, s]));
  const used = new Set(lines.map((l) => l.key));
  const options = stock.map((s) => ({ value: s.key, label: `${s.name} · còn ${formatQty(s.stock, s.unit)}`, searchText: s.name, disabled: s.stock <= 0 }));
  const costVnd = lines.reduce((sum, l) => sum + (byKey.get(l.key)?.unitCostVnd ?? 0) * (l.quantity ?? 0), 0);
  const setLine = (i: number, patch: Partial<Line>) => setLines((list) => list.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  function submit(event: FormEvent) {
    event.preventDefault();
    const givenAt = dayToIso(day);
    const picked = lines.filter((l) => l.key);
    const next: Record<string, string> = {};
    if (!recipient.trim()) next.recipient = "Ghi người nhận hoặc dịp tặng.";
    if (!givenAt) next.givenAt = "Nhập ngày dạng ngày/tháng/năm, ví dụ 05/12/2026.";
    if (picked.length === 0) next.items = "Chọn ít nhất một món.";
    const over = picked.find((l) => (l.quantity ?? 0) < 1 || (l.quantity ?? 0) > (byKey.get(l.key)?.stock ?? 0));
    if (!next.items && over) next.items = `Số lượng "${byKey.get(over.key)?.name}" phải từ 1 tới số còn trong kho.`;
    if (Object.keys(next).length) return setErrors(next);
    run(async () => {
      const items = picked.map((l) => ({ kind: byKey.get(l.key)!.kind, id: byKey.get(l.key)!.id, quantity: l.quantity }));
      await api.post("/gifts", { recipient, givenAt, note: note || null, items });
      showToast("Đã ghi hàng tặng.", { desc: "Kho đã trừ, chi phí tính vào lợi nhuận tháng tặng." });
      onSaved();
      onClose();
    }, "Chưa ghi được hàng tặng");
  }

  return (
    <Modal
      open
      onClose={onClose}
      locked={submitting}
      wide
      title="Ghi hàng tặng"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>Huỷ</Button>
          <Button type="submit" form="gift-form" loading={submitting}>Trừ kho và lưu</Button>
        </>
      }
    >
      <form id="gift-form" onSubmit={submit} noValidate className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Người nhận hoặc dịp" error={errors.recipient}>
            <Input value={recipient} onChange={(e) => setRecipient(e.target.value)} placeholder="VD: Khách quen chị Lan, hội chợ Tết" disabled={submitting} />
          </Field>
          <Field label="Ngày tặng" hint="Dạng ngày/tháng/năm." error={errors.givenAt}>
            <Input value={day} onChange={(e) => setDay(e.target.value)} inputMode="numeric" disabled={submitting} />
          </Field>
        </div>
        <fieldset className="flex flex-col gap-2" disabled={submitting} aria-describedby={errors.items ? "gift-items-error" : undefined}>
          <legend className="mb-1 text-sm font-medium">Món tặng</legend>
          {lines.map((line, i) => (
            <div key={i} className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <Select
                  ariaLabel={`Món ${i + 1}`}
                  value={line.key || null}
                  onChange={(key) => setLine(i, { key })}
                  options={options.map((o) => ({ ...o, disabled: o.disabled || (used.has(o.value) && o.value !== line.key) }))}
                  placeholder="Chọn món"
                  searchable
                />
              </div>
              <div className="w-28">
                <NumberInput aria-label={`Số lượng món ${i + 1}`} value={line.quantity} onChange={(quantity) => setLine(i, { quantity })} decimals={0} />
              </div>
              <IconButton label={`Bỏ món ${i + 1}`} onClick={() => setLines((list) => list.filter((_, j) => j !== i))} disabled={lines.length === 1} className="hover:text-err">
                <TrashIcon size={18} />
              </IconButton>
            </div>
          ))}
          {errors.items && <p id="gift-items-error" role="alert" className="text-sm text-err">{errors.items}</p>}
          <Button variant="text" size="sm" className="self-start" onClick={() => setLines((list) => [...list, { key: "", quantity: 1 }])} disabled={lines.length >= 30}>
            <PlusIcon size={16} /> Thêm món
          </Button>
        </fieldset>
        <Field label="Ghi chú" optional>
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} disabled={submitting} />
        </Field>
        <p className="rounded-md bg-paper-2 p-3 text-sm" aria-live="polite">
          Chi phí theo giá vốn hiện tại: <strong>{formatVnd(Math.round(costVnd))}</strong>. Số này trừ vào lợi nhuận tháng tặng.
        </p>
      </form>
    </Modal>
  );
}
