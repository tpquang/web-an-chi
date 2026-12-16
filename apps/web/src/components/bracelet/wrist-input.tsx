"use client";

import { MinusIcon, PlusIcon } from "../icons";

const stepButton = "inline-flex size-11 flex-none items-center justify-center rounded-md border border-line-strong hover:border-wood disabled:opacity-50";
const cmText = (value: number) => `${value.toLocaleString("vi-VN")} cm`;

type StepperProps = {
  value: number;
  onDecrease(): void;
  onIncrease(): void;
  canDecrease: boolean;
  canIncrease: boolean;
  // Nhãn đọc cho nút chỉ có icon, nói rõ mỗi lần bấm đổi bao nhiêu
  decreaseLabel: string;
  increaseLabel: string;
  className?: string;
  outputClassName?: string;
};

// Chu vi cổ tay: nút trừ, số đo, nút cộng. Form khởi tạo bước 0,5 cm; ô cổ tay khi thiết kế bước một hạt.
// Chỉ dùng cho vòng đơn, chuỗi 108 hạt không chỉnh cổ tay
export function WristStepper({ value, onDecrease, onIncrease, canDecrease, canIncrease, decreaseLabel, increaseLabel, className = "", outputClassName = "bg-surface" }: StepperProps) {
  return (
    <div role="group" aria-label="Chu vi cổ tay" className={`flex items-center gap-2 ${className}`}>
      <button type="button" aria-label={decreaseLabel} title={decreaseLabel} onClick={onDecrease} disabled={!canDecrease} className={stepButton}>
        <MinusIcon />
      </button>
      <output aria-live="polite" className={`flex min-h-11 min-w-0 flex-1 items-center justify-center rounded-md border border-line text-lg tabular-nums ${outputClassName}`}>
        {cmText(value)}
      </output>
      <button type="button" aria-label={increaseLabel} title={increaseLabel} onClick={onIncrease} disabled={!canIncrease} className={stepButton}>
        <PlusIcon />
      </button>
    </div>
  );
}

// Thanh kéo đi nhanh cả dải cỡ, từ cổ tay em bé tới người lớn. Phím mũi tên đi từng bước step
export function WristSlider({ value, min, max, step = 0.5, onChange }: { value: number; min: number; max: number; step?: number; onChange(value: number): void }) {
  return (
    <div className="flex flex-col">
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label="Kéo để chọn chu vi cổ tay"
        aria-valuetext={cmText(value)}
        className="h-11 w-full accent-(--wood)"
      />
      <p aria-hidden className="flex justify-between text-xs text-ink-3 tabular-nums">
        <span>{cmText(min)}</span>
        <span>{cmText(max)}</span>
      </p>
    </div>
  );
}
