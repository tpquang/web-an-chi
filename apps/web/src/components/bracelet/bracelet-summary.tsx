"use client";

import { accentText, beadMix, beadTitle, cm } from "@/lib/bracelet";
import { formatVnd } from "@/lib/site";
import { useState } from "react";
import { PlusIcon, SlidersIcon } from "../icons";
import { Button } from "../ui/button";
import { useLaunchLabel } from "../launch/launch-clock";
import { BraceletAccent, BraceletNotes, FitChoice } from "./bracelet-options";
import type { BraceletState } from "./use-bracelet";
import { WristSlider, WristStepper } from "./wrist-input";

// Ô cổ tay: compact cho thanh trên của sheet điện thoại. Cột phải máy tính gọn hai dòng thông tin,
// bấm nút cài đặt mới mở phần chỉnh số đo. Vòng đơn: cổ tay khuyên dùng tính từ hạt đang xâu (cộng đúng cỡ từng hạt,
// trừ độ thoáng kiểu đeo), nút trừ cộng bớt thêm một hạt. Chuỗi 108 hạt có số hạt cố định nên không chỉnh cổ tay (chủ shop chốt 12/2026)
export function WristSize({ state, compact }: { state: BraceletState; compact?: boolean }) {
  const { rules, wristCm, setWristCm, lengthMm, easeCm, mainBead, mala, stepBead } = state;
  const [open, setOpen] = useState(false);
  const { min, max } = rules.wristCm;
  const value = `${wristCm.toLocaleString("vi-VN")} cm`;

  if (mala) {
    // Điện thoại: khung 3D đã ghi số hạt và chiều dài chuỗi, nhường chỗ cho vòng
    if (compact) return null;
    return (
      <section aria-labelledby="co-tay" className="rounded-xl border border-line bg-surface p-4 text-sm text-ink-2 tabular-nums">
        <h2 id="co-tay" className="text-ink-2">
          Chuỗi <span className="font-semibold text-ink">{rules.mala.beads} hạt{mainBead ? ` ${mainBead.sizeMm} mm` : ""}</span>
        </h2>
        <p className="mt-0.5">Dài {cm(lengthMm)} cm, quấn nhiều vòng quanh cổ tay. Số hạt cố định nên không cần đo cổ tay.</p>
      </section>
    );
  }

  const size = stepBead ? ` ${stepBead.sizeMm} mm` : "";
  const stepper = (className?: string) => (
    <WristStepper
      value={wristCm}
      onDecrease={() => state.stepWrist(-1)}
      onIncrease={() => state.stepWrist(1)}
      canDecrease={state.canShrink}
      canIncrease={state.canGrow}
      decreaseLabel={`Bớt một hạt${size}`}
      increaseLabel={`Thêm một hạt${size}`}
      className={className}
    />
  );

  if (compact) {
    return (
      <div className="flex items-center gap-3 rounded-lg bg-paper-2 p-2 pl-3">
        <span className="flex-none text-sm text-ink-2">Cổ tay</span>
        {stepper("flex-1")}
        <p className="flex-none text-right text-xs text-ink-3">
          Vòng dài
          <span className="block text-lg font-semibold text-wood tabular-nums">{cm(lengthMm)} cm</span>
        </p>
      </div>
    );
  }

  return (
    <section aria-labelledby="co-tay" className="rounded-xl border border-line bg-surface p-4">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1 text-sm text-ink-2 tabular-nums" aria-live="polite">
          <h2 id="co-tay" className="text-ink-2">
            Cổ tay khuyên dùng <span className="font-semibold text-ink">{value}</span>
          </h2>
          <p className="mt-0.5">
            Vòng dài <span className="font-semibold text-wood">{cm(lengthMm)} cm</span> ({beadMix(state.ringBeads)})
          </p>
        </div>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="co-tay-chi-tiet"
          aria-label="Chỉnh số đo cổ tay"
          onClick={() => setOpen(!open)}
          className="inline-flex size-11 flex-none items-center justify-center rounded-full border border-line-strong text-ink-2 transition-colors duration-(--d-fast) hover:border-wood hover:text-wood aria-expanded:border-wood aria-expanded:bg-wood-soft aria-expanded:text-wood"
        >
          <SlidersIcon />
        </button>
      </div>
      {open && (
        <div id="co-tay-chi-tiet" className="mt-4 flex flex-col gap-3 border-t border-line pt-4">
          <p className="text-sm text-ink-2">Chu vi cổ tay, từ cỡ em bé tới người lớn. Nút trừ, cộng bớt hoặc thêm một hạt{size}, thanh kéo tự thêm bớt hạt cho vừa.</p>
          {stepper()}
          <WristSlider value={wristCm} min={min} max={max} step={0.1} onChange={setWristCm} />
          <FitChoice state={state} />
          <p className="text-sm text-ink-2">Cổ tay khuyên dùng bằng chiều dài vòng (cộng đúng cỡ từng hạt) trừ {easeCm.toLocaleString("vi-VN")} cm cho thoáng tay.</p>
          <p className="text-sm text-ink-3">Quấn thước dây sát cổ tay, ngay dưới xương cổ tay, đọc số chỗ hai đầu gặp nhau.</p>
        </div>
      )}
    </section>
  );
}

// Cột trái máy tính, dưới kho hạt: hạt chủ, cổ tay, rồi chốt vòng (tạm tính, nút lưu vào giỏ), ghi chú, chi tiết hạt
export function BraceletSummary({ state, salesOpen, preorder }: { state: BraceletState; salesOpen: boolean; preorder: boolean }) {
  const { lines, rules, totalVnd, addToCart, gift, note } = state;
  const launchDateLabel = useLaunchLabel();
  // Dòng tóm tắt dưới tiêu đề Ghi chú để khách thấy đã chọn gì mà không cần mở
  const noteSummary = [
    rules.cords.find((c) => c.id === state.cord)?.name,
    gift.box && "hộp quà",
    gift.wrap && "bọc quà",
    gift.card !== undefined && "thiệp",
    note.trim() && "có yêu cầu",
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="flex flex-col gap-6">
      <BraceletAccent state={state} />
      <WristSize state={state} />

      {/* Chốt vòng ngay dưới cổ tay: giá, tình trạng vừa tay, nút lưu vào giỏ (mở bảng giỏ hàng bên phải) */}
      <section aria-labelledby="chot-vong" className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4">
        <h2 id="chot-vong" className="sr-only">
          Lưu vòng
        </h2>
        <p className="flex items-baseline justify-between" aria-live="polite">
          <span className="font-medium">Tạm tính</span>
          <span className="font-serif text-[28px] leading-tight font-semibold text-wood tabular-nums">{formatVnd(totalVnd)}</span>
        </p>
        <FitStatus state={state} className="text-sm" />
        {salesOpen || preorder ? (
          <>
            <Button size="lg" block onClick={addToCart}>
              {state.editing ? "Cập nhật vòng trong giỏ" : "Lưu vòng vào giỏ hàng"}
            </Button>
            {!salesOpen && <p className="text-sm text-ink-2">Shop giao từ ngày {launchDateLabel}. Vòng đặt trước ngày này là đơn đặt chờ.</p>}
          </>
        ) : (
            <p className="rounded-2xl bg-wood-soft p-4 text-sm">
              <span className="block font-medium text-wood">Chờ ngày mở bán {launchDateLabel}</span>
              Vòng thiết kế đặt được từ ngày này. Thiết kế của bạn được lưu trên trình duyệt này để đặt khi shop mở bán.
            </p>
        )}
      </section>

      {/* Ghi chú cho shop: loại dây, hộp quà, bọc quà, thiệp, yêu cầu khác */}
      <details className="group rounded-xl border border-line bg-surface">
        <summary className="flex min-h-13 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2 font-medium">
          <span>
            Ghi chú
            <span className="block text-sm font-normal text-ink-3">{noteSummary}</span>
          </span>
          <PlusIcon aria-hidden className="flex-none transition-transform duration-(--d-base) group-open:rotate-45" />
        </summary>
        <div className="px-4 pb-4">
          <BraceletNotes state={state} />
        </div>
      </details>

      <section aria-labelledby="thiet-ke" className="flex flex-col gap-3">
        <h2 id="thiet-ke" className="text-xs tracking-widest text-ink-3 uppercase">
          Thiết kế của bạn
        </h2>
        <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 text-sm tabular-nums">
          {lines.map(({ bead, count, vnd }) => (
            <div key={bead.slug} className="contents">
              <dt className="text-ink-2">
                {count} {beadTitle(bead)} {bead.kind === "BEAD" ? `${bead.sizeMm} mm` : ""}
              </dt>
              <dd className="text-right">{formatVnd(vnd)}</dd>
            </div>
          ))}
          {state.accentCount > 0 && (
            <>
              <dt className="text-ink-2">Hạt chủ và tua ({accentText(state.accentParts)})</dt>
              <dd className="text-right">{formatVnd(state.accentVnd)}</dd>
            </>
          )}
          {rules.feeVnd > 0 && (
            <>
              <dt className="text-ink-2">Công xâu vòng</dt>
              <dd className="text-right">{formatVnd(rules.feeVnd)}</dd>
            </>
          )}
        </dl>
      </section>
    </div>
  );
}

// Lỗi chặn lưu tô đỏ; lệch cỡ tay chỉ là gợi ý, vòng vẫn lưu được
export function FitStatus({ state, className }: { state: BraceletState; className: string }) {
  const { problem, hint, mala, rules } = state;
  // Vòng đơn vừa dải cổ tay: ghi luôn chiều dài và cổ tay khuyên dùng theo kiểu đeo đang chọn
  return (
    <p role="status" className={`${className} ${problem ? "text-err" : hint ? "text-warn" : "text-ok"}`}>
      {problem ?? hint ?? (mala ? `Chuỗi đủ ${rules.mala.beads} hạt.` : fitText(state))}
    </p>
  );
}

function fitText({ lengthMm, wristCm, fit, rules }: BraceletState) {
  const fitName = rules.fits.find((f) => f.id === fit)?.name.toLowerCase();
  return `Vòng dài ${cm(lengthMm)} cm, vừa cổ tay ${wristCm.toLocaleString("vi-VN")} cm${fitName ? ` khi đeo ${fitName}` : ""}.`;
}

// Đang sửa một vòng trong giỏ: báo cho khách và cho thôi sửa
export function EditingNotice({ state }: { state: BraceletState }) {
  if (!state.editing) return null;
  return (
    <div role="status" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-xl border border-wood/40 bg-wood-soft px-4 py-2 text-sm">
      <p>Bạn đang sửa một vòng trong giỏ. Bấm cập nhật để lưu thay đổi.</p>
      <button type="button" onClick={state.stopEditing} className="min-h-11 font-medium text-wood underline-offset-4 hover:underline">
        Thôi sửa, lưu thành vòng mới
      </button>
    </div>
  );
}
