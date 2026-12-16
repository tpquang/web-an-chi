"use client";

import { useEffect, useRef, useState } from "react";
import type { Bead } from "@/lib/api";
import { WRIST_PRESETS, cm, isTramBead, malaBead, malaSizeNote, wristPreset } from "@/lib/bracelet";
import { formatVnd } from "@/lib/site";
import { Button } from "../ui/button";
import { useBeadSnapshots } from "./use-bead-snapshots";
import type { BraceletSetupValues, BraceletState } from "./use-bracelet";
import { WristSlider, WristStepper } from "./wrist-input";

// Chuỗi 108 hạt có số hạt cố định nên bỏ bước cổ tay
const STEPS = ["Loại vòng", "Hạt trầm", "Cổ tay"] as const;

const optionBase =
  "flex min-h-11 cursor-pointer rounded-lg border border-line-strong bg-surface transition-colors duration-(--d-fast) hover:border-wood has-checked:border-wood has-checked:bg-wood-soft has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-wood";
const option = `${optionBase} items-center gap-3 p-3 text-left`;
// Ô cỡ hạt: cỡ trên, giá dưới, ba ô một hàng kể cả màn 320px
const sizeOption = `${optionBase} flex-col items-center justify-center gap-0.5 px-2 py-3 text-center tabular-nums`;

// Form khởi tạo vòng theo bước: loại vòng, hạt trầm (loại trầm rồi cỡ), cổ tay và kiểu đeo (chỉ vòng đơn). Xong mới vào thiết kế.
// Giá trị mở sẵn theo vòng đang có, để "Cài đặt lại" chỉ cần sửa chỗ muốn đổi
export function BraceletSetup({ state, onDone }: { state: BraceletState; onDone(values: BraceletSetupValues): void }) {
  const { rules, beads } = state;
  const tram = beads.filter(isTramBead);
  const shots = useBeadSnapshots(beads);
  const start = state.mainBead && tram.some((b) => b.slug === state.mainBead!.slug) ? state.mainBead : (tram.find((b) => b.stock > 0) ?? tram[0]);

  const [step, setStep] = useState(0);
  // Hướng trượt: tiến thì nội dung vào từ phải, lùi thì vào từ trái
  const [forward, setForward] = useState(true);
  const [wraps, setWraps] = useState(state.wraps);
  const [slug, setSlug] = useState(start?.slug ?? "");
  const [wrist, setWrist] = useState(state.wristCm);
  const [fitId, setFitId] = useState(state.fit);
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  // Đổi bước thì đưa focus về tiêu đề bước, để bàn phím và máy đọc màn hình đi tiếp từ đầu bước mới
  useEffect(() => {
    if (first.current) return void (first.current = false);
    heading.current?.focus();
  }, [step]);

  const steps = wraps > 1 ? STEPS.slice(0, 2) : STEPS;
  const bead = tram.find((b) => b.slug === slug);
  // Mỗi loại trầm một lựa chọn (thẻ có ảnh hạt), rồi các cỡ của loại đó kèm giá mỗi hạt
  const materials = [...new Map(tram.map((b) => [b.material, b])).values()];
  const ofMaterial = tram.filter((b) => b.material === bead?.material).sort((a, b) => a.sizeMm - b.sizeMm);
  const ease = rules.fits.find((f) => f.id === fitId)?.easeCm ?? 0;
  const targetMm = Math.round((wrist + ease) * 10);
  const { min, max } = rules.wristCm;

  // Chọn chuỗi thì tự đổi sang cỡ hạt khuyên dùng cho chuỗi (6 mm), quay về vòng đơn thì trả hạt lúc mở form.
  // Khách chủ động chọn cỡ khác ở bước hạt vẫn được, kèm câu nhắc
  function pickWraps(n: number) {
    setWraps(n);
    const next = n > 1 ? malaBead(rules, tram, bead?.material) : start;
    if (next) setSlug(next.slug);
  }

  // Đổi loại trầm: chuỗi lấy cỡ khuyên dùng; vòng đơn giữ cỡ đang chọn nếu loại mới có cỡ đó, không thì lấy cỡ còn hàng đầu tiên
  function pickMaterial(material: string) {
    const list = tram.filter((b) => b.material === material);
    const same = wraps > 1 ? malaBead(rules, list) : (list.find((b) => b.sizeMm === bead?.sizeMm) ?? list.find((b) => b.stock > 0) ?? list[0]);
    if (same) setSlug(same.slug);
  }

  function go(next: number) {
    setForward(next > step);
    setStep(next);
  }

  const canNext = step !== 1 || !!bead;

  return (
    <section aria-labelledby="khoi-tao-vong" className="rounded-3xl bg-surface p-5 md:p-8 lg:w-2/3">
      <h2 id="khoi-tao-vong" className="sr-only">
        Khởi tạo vòng
      </h2>
      <ol className="mb-6 flex gap-2">
        {steps.map((label, i) => (
          <li key={label} aria-current={i === step ? "step" : undefined} className="flex flex-1 flex-col gap-2">
            <span aria-hidden className={`h-1 rounded-full transition-colors duration-(--d-page) ease-(--ease-out) ${i <= step ? "bg-wood" : "bg-paper-2"}`} />
            <span className={`text-xs ${i === step ? "font-semibold text-wood" : "text-ink-3"}`}>
              <span className="sr-only">Bước {i + 1}: </span>
              {label}
            </span>
          </li>
        ))}
      </ol>

      {/* Mỗi bước dựng lại theo key, trượt và hiện dần khi vào */}
      <div
        key={step}
        className={`flex flex-col gap-5 transition-[opacity,translate] duration-(--d-page) ease-(--ease-ios) motion-reduce:transition-none starting:opacity-0 ${forward ? "starting:translate-x-6" : "starting:-translate-x-6"}`}
      >
        {step === 0 && (
          <>
            <StepTitle ref={heading} n={1} title="Bạn muốn làm loại vòng nào?" />
            <fieldset className="flex flex-col gap-2">
              <legend className="sr-only">Loại vòng</legend>
              <label className={option}>
                <input type="radio" name="loai-vong" checked={wraps === 1} onChange={() => pickWraps(1)} className="accent-(--wood)" />
                <span>
                  <span className="block font-medium">Vòng đơn</span>
                  <span className="block text-sm text-ink-3">Một vòng quanh cổ tay, số hạt theo cỡ tay của bạn.</span>
                </span>
              </label>
              {rules.mala.wraps.map((n) => (
                <label key={n} className={option}>
                  <input type="radio" name="loai-vong" checked={wraps === n} onChange={() => pickWraps(n)} className="accent-(--wood)" />
                  <span>
                    <span className="block font-medium">
                      Chuỗi {rules.mala.beads} hạt quấn {n} vòng
                    </span>
                    <span className="block text-sm text-ink-3">
                      Đủ {rules.mala.beads} hạt, quấn nhiều vòng quanh cổ tay. Khuyên dùng hạt {rules.mala.recommendedSizeMm} mm.
                    </span>
                  </span>
                </label>
              ))}
            </fieldset>
          </>
        )}

        {step === 1 && (
          <>
            <StepTitle ref={heading} n={2} title="Chọn loại trầm và cỡ hạt" />
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-medium">Loại trầm</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {materials.map((b) => (
                  <label key={b.material} className={option}>
                    <input type="radio" name="loai-tram" checked={bead?.material === b.material} onChange={() => pickMaterial(b.material)} className="sr-only" />
                    <BeadThumb bead={b} shot={shots.get(b.slug)} />
                    <span className="min-w-0">
                      <span className="block font-medium">{b.material}</span>
                      {b.note && <span className="block text-sm text-ink-3">{b.note}</span>}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-medium">Cỡ hạt, giá mỗi hạt</legend>
              <div className="grid grid-cols-3 gap-2">
                {ofMaterial.map((b) => (
                  <label key={b.slug} className={sizeOption}>
                    <input type="radio" name="co-hat" checked={slug === b.slug} onChange={() => setSlug(b.slug)} className="sr-only" />
                    <span className="font-medium">{b.sizeMm} mm</span>
                    <span className="text-sm text-wood">{formatVnd(b.priceVnd)}</span>
                    {wraps > 1 && b.sizeMm === rules.mala.recommendedSizeMm && <span className="text-xs text-ink-3">Khuyên dùng</span>}
                  </label>
                ))}
              </div>
            </fieldset>
            {/* Chuỗi không qua bước cổ tay: báo luôn độ dài để khách hình dung */}
            {wraps > 1 && bead && (
              <p aria-live="polite" className="rounded-lg bg-paper-2 p-4 text-sm text-ink-2 tabular-nums">
                {malaSizeNote(rules, bead, true) ??
                  `Chuỗi ${rules.mala.beads} hạt ${bead.sizeMm} mm dài khoảng ${cm(rules.mala.beads * bead.sizeMm)} cm, quấn nhiều vòng quanh cổ tay.`}{" "}
                Số hạt cố định nên không cần đo cổ tay.
              </p>
            )}
          </>
        )}

        {step === 2 && (
          <>
            <StepTitle ref={heading} n={3} title="Kích thước cổ tay" />
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-medium">Vòng cho ai</legend>
              <div className="grid max-w-96 grid-cols-2 gap-2">
                {WRIST_PRESETS.map((p) => (
                  <label key={p.id} className={sizeOption}>
                    <input type="radio" name="co-tay" checked={wristPreset(wrist).id === p.id} onChange={() => setWrist(p.cm)} className="sr-only" />
                    <span className="font-medium">{p.label}</span>
                    <span className="text-sm text-ink-3">khoảng {p.cm} cm</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="flex max-w-96 flex-col gap-2">
              <p className="text-sm text-ink-2">Chu vi cổ tay, chỉnh cho đúng số đo nếu bạn đã đo</p>
              <WristStepper
                value={wrist}
                onDecrease={() => setWrist(Math.max(min, wrist - 0.5))}
                onIncrease={() => setWrist(Math.min(max, wrist + 0.5))}
                canDecrease={wrist > min}
                canIncrease={wrist < max}
                decreaseLabel="Giảm 0,5 cm"
                increaseLabel="Tăng 0,5 cm"
                outputClassName="bg-paper"
              />
              <WristSlider value={wrist} min={min} max={max} onChange={setWrist} />
              <p className="text-sm text-ink-3">Quấn thước dây sát cổ tay, ngay dưới xương cổ tay, đọc số chỗ hai đầu gặp nhau.</p>
            </div>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-medium">Kiểu đeo</legend>
              <div className="flex flex-wrap gap-2">
                {rules.fits.map((f) => (
                  <label key={f.id} className={option}>
                    <input type="radio" name="kieu-deo" checked={fitId === f.id} onChange={() => setFitId(f.id)} className="accent-(--wood)" />
                    {f.name} (+{f.easeCm.toLocaleString("vi-VN")} cm)
                  </label>
                ))}
              </div>
            </fieldset>
            {bead && (
              <p aria-live="polite" className="rounded-lg bg-paper-2 p-4 text-sm text-ink-2 tabular-nums">
                Vòng dài khoảng <span className="font-semibold text-wood">{cm(targetMm)} cm</span>, {Math.round(targetMm / bead.sizeMm)} hạt {bead.sizeMm} mm. Vào
                thiết kế, cổ tay khuyên dùng tự đổi theo số hạt bạn thêm bớt.
              </p>
            )}
          </>
        )}
      </div>

      {/* Quay lại bên trái, nút tiến (Tiếp tục, Bắt đầu thiết kế) luôn ở mép phải, kể cả trên điện thoại */}
      <div className="mt-8 flex items-center gap-3">
        {step > 0 && (
          <Button size="lg" variant="outline" onClick={() => go(step - 1)}>
            Quay lại
          </Button>
        )}
        <span className="flex-1" />
        {step < steps.length - 1 ? (
          <Button size="lg" onClick={() => go(step + 1)} disabled={!canNext}>
            Tiếp tục
          </Button>
        ) : (
          <Button size="lg" onClick={() => bead && onDone({ wraps, slug, wrist, fitId })} disabled={!bead}>
            Bắt đầu thiết kế
          </Button>
        )}
      </div>
    </section>
  );
}

function StepTitle({ ref, n, title }: { ref: React.Ref<HTMLHeadingElement>; n: number; title: string }) {
  return (
    <h3 ref={ref} tabIndex={-1} className="font-serif text-[clamp(26px,3vw,32px)] leading-tight focus:outline-none">
      <span className="sr-only">Bước {n}. </span>
      {title}
    </h3>
  );
}

// Ảnh hạt: ảnh chụp từ CMS, chưa có thì ảnh hạt 3D chụp tạm (useBeadSnapshots), chưa chụp xong thì chấm màu
function BeadThumb({ bead, shot }: { bead: Bead; shot?: string }) {
  const src = bead.texture?.thumb ? `/api/bead-textures/${bead.texture.id}/thumb?v=${bead.texture.version}` : shot;
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" width={44} height={44} loading="lazy" decoding="async" className="size-11 flex-none" />
  ) : (
    <span aria-hidden className="size-9 flex-none rounded-full shadow-e1" style={{ background: bead.color }} />
  );
}
