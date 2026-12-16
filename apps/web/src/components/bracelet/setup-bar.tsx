"use client";

import { useEffect, useRef, useState } from "react";
import { WRIST_PRESETS, isTramBead, malaBead, malaSizeNote, wristPreset } from "@/lib/bracelet";
import { formatVnd } from "@/lib/site";
import { Button } from "../ui/button";
import { showToast } from "../ui/toast";
import type { BraceletState } from "./use-bracelet";

const segmentOption =
  "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-3 text-sm whitespace-nowrap text-ink-2 transition-colors duration-(--d-fast) hover:text-ink has-checked:bg-wood has-checked:font-medium has-checked:text-on-wood has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-wood";

// Máy tính: cài đặt gọn một hàng nằm trên khu thiết kế (loại vòng, cỡ tay người lớn hoặc trẻ em, cỡ hạt).
// Chọn xong phải bấm "Dựng lại vòng" mới thay vòng, để khách không mất các hạt đã xếp chỉ vì lỡ bấm. Có thay đổi thì hiện
// dải nền gỗ nhạt nói vòng mới ra sao, nút chính "Dựng lại vòng" và nút "Giữ như cũ"; chưa đổi gì thì không có nút
// (chủ shop chốt 12/2026: nút viền mờ khó thấy). Chuỗi 108 hạt không chỉnh cổ tay nên ẩn cỡ tay, chọn chuỗi thì tự đổi
// sang cỡ hạt khuyên dùng (6 mm), khách chọn cỡ khác vẫn được kèm câu nhắc
export function SetupBar({ state }: { state: BraceletState }) {
  const { rules, beads } = state;
  const tram = beads.filter(isTramBead);
  const current = state.mainBead && tram.some((b) => b.slug === state.mainBead!.slug) ? state.mainBead : tram[0];
  const currentSize = wristPreset(state.wristCm).id;

  const [wraps, setWraps] = useState(state.wraps);
  const [slug, setSlug] = useState(current?.slug ?? "");
  const [size, setSize] = useState(currentSize);
  const section = useRef<HTMLElement>(null);

  function revert() {
    setWraps(state.wraps);
    if (current) setSlug(current.slug);
    setSize(currentSize);
  }

  // Vòng đổi từ chỗ khác (hoàn tác, thêm bớt hạt, form điện thoại) thì hàng cài đặt theo vòng
  useEffect(revert, [state.wraps, current?.slug, currentSize]); // eslint-disable-line react-hooks/exhaustive-deps

  const mala = wraps > 1;
  const bead = tram.find((b) => b.slug === slug);
  const materials = [...new Set(tram.map((b) => b.material))];
  const ofMaterial = tram.filter((b) => b.material === bead?.material).sort((a, b) => a.sizeMm - b.sizeMm);
  const preset = WRIST_PRESETS.find((p) => p.id === size) ?? WRIST_PRESETS[0];
  // Đang chọn chuỗi thì cỡ tay không dùng tới, đổi cỡ tay không tính là thay đổi
  const sizeChanged = !mala && size !== currentSize;
  const changed = wraps !== state.wraps || slug !== current?.slug || sizeChanged;
  const wrist = sizeChanged ? preset.cm : state.wristCm;

  // Chọn chuỗi thì tự đổi sang hạt khuyên dùng cho chuỗi; quay về đúng loại vòng đang có thì trả lại hạt của vòng
  function pickWraps(n: number) {
    setWraps(n);
    const next = n === state.wraps ? current : n > 1 ? malaBead(rules, tram, bead?.material) : undefined;
    if (next) setSlug(next.slug);
  }

  // Đổi loại trầm (khi shop bán từ hai loại trở lên): chuỗi lấy cỡ khuyên dùng, vòng đơn giữ cỡ đang chọn nếu loại mới có
  function pickMaterial(material: string) {
    const list = tram.filter((b) => b.material === material);
    const same = mala ? malaBead(rules, list) : (list.find((b) => b.sizeMm === bead?.sizeMm) ?? list.find((b) => b.stock > 0) ?? list[0]);
    if (same) setSlug(same.slug);
  }

  function apply() {
    if (!bead) return;
    state.setup({ wraps, slug, wrist, fitId: state.fit });
    // Dải báo mất cùng nút vừa bấm: đưa focus về đầu hàng cài đặt để bàn phím không rơi về đầu trang
    section.current?.focus({ preventScroll: true });
    showToast({ type: "success", title: "Đã dựng lại vòng", desc: "Bấm Hoàn tác nếu muốn lấy lại vòng cũ." });
  }

  const summary = !bead
    ? ""
    : mala
      ? `chuỗi ${rules.mala.beads} hạt ${bead.sizeMm} mm`
      : `vòng đơn cổ tay ${wrist.toLocaleString("vi-VN")} cm, hạt ${bead.sizeMm} mm`;
  const sizeNote = mala && bead ? malaSizeNote(rules, bead, true) : null;

  return (
    <section ref={section} id="cai-dat-vong" tabIndex={-1} aria-labelledby="cai-dat-vong-tieu-de" className="mb-6 rounded-3xl bg-surface p-4 focus:outline-none">
      <h2 id="cai-dat-vong-tieu-de" className="sr-only">
        Cài đặt vòng
      </h2>
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <BarGroup label="Loại vòng">
          <label className={segmentOption}>
            <input type="radio" name="bar-loai-vong" checked={wraps === 1} onChange={() => pickWraps(1)} className="sr-only" />
            Vòng đơn
          </label>
          {rules.mala.wraps.map((n) => (
            <label key={n} className={segmentOption}>
              <input type="radio" name="bar-loai-vong" checked={wraps === n} onChange={() => pickWraps(n)} className="sr-only" />
              {rules.mala.beads} hạt · quấn {n} vòng
            </label>
          ))}
        </BarGroup>
        {!mala && (
          <BarGroup label="Cỡ tay">
            {WRIST_PRESETS.map((p) => (
              <label key={p.id} className={segmentOption} title={`Cổ tay khoảng ${p.cm} cm`}>
                <input type="radio" name="bar-co-tay" checked={size === p.id} onChange={() => setSize(p.id)} className="sr-only" />
                {p.label}
              </label>
            ))}
          </BarGroup>
        )}
        {materials.length > 1 && (
          <BarGroup label="Loại trầm">
            {materials.map((m) => (
              <label key={m} className={segmentOption}>
                <input type="radio" name="bar-loai-tram" checked={bead?.material === m} onChange={() => pickMaterial(m)} className="sr-only" />
                {m}
              </label>
            ))}
          </BarGroup>
        )}
        <BarGroup label="Cỡ hạt">
          {ofMaterial.map((b) => (
            <label key={b.slug} className={`${segmentOption} tabular-nums`} title={`${formatVnd(b.priceVnd)} / hạt`}>
              <input type="radio" name="bar-co-hat" checked={slug === b.slug} onChange={() => setSlug(b.slug)} className="sr-only" />
              {b.sizeMm} mm{mala && b.sizeMm === rules.mala.recommendedSizeMm ? " · khuyên dùng" : ""}
            </label>
          ))}
        </BarGroup>
      </div>

      {/* Vùng báo luôn có sẵn để máy đọc màn hình đọc dải báo khi nó hiện */}
      <div aria-live="polite">
        {changed && bead && (
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl bg-wood-soft py-3 pr-3 pl-4 transition-[opacity,translate] duration-(--d-base) ease-(--ease-ios) motion-reduce:transition-none starting:-translate-y-1 starting:opacity-0">
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-medium text-ink">Vòng mới: {summary}.</p>
              <p className="text-ink-2">Bấm Dựng lại vòng để áp dụng, các hạt đang xếp trên vòng sẽ được thay.</p>
              {sizeNote && <p className="mt-1 text-ink-2">{sizeNote}</p>}
            </div>
            <div className="flex items-center gap-5">
              <Button variant="text" onClick={revert}>
                Giữ như cũ
              </Button>
              <Button onClick={apply}>Dựng lại vòng</Button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function BarGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-xs tracking-widest text-ink-3 uppercase">{label}</legend>
      <div className="flex flex-wrap gap-1 rounded-lg bg-paper-2 p-1">{children}</div>
    </fieldset>
  );
}
