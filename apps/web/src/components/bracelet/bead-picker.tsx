"use client";

import { type ReactNode, useState } from "react";
import type { Bead } from "@/lib/api";
import { beadGroup, beadTabs, beadTitle } from "@/lib/bracelet";
import { formatVnd } from "@/lib/site";
import { useBeadSnapshots } from "./use-bead-snapshots";
import type { BraceletState } from "./use-bracelet";

type Props = {
  state: BraceletState;
  // Chạm thì chạy onTap, kéo thì thả hạt vào vòng
  onBeadPointer(bead: Bead, event: React.PointerEvent, onTap: () => void): void;
  // Tab tuỳ chọn chỉ có trên điện thoại, máy tính để tuỳ chọn ở cột phải
  options: ReactNode;
};

const segment =
  "min-h-11 flex-1 rounded-md px-2 text-sm font-medium whitespace-nowrap text-ink-2 transition-colors duration-(--d-fast) hover:text-ink aria-pressed:bg-wood aria-pressed:text-on-wood";

export function BeadPicker({ state, onBeadPointer, options }: Props) {
  const { beads, mainBead, counts, insert } = state;
  // Mỗi loại trầm một tab, bên dưới là các cỡ hạt. Mở sẵn tab loại trầm của hạt chính
  const tabs = beadTabs(beads);
  const [picked, setTab] = useState<string | null>(null);
  const tab = picked ?? tabs.find((t) => mainBead && t.beads.includes(mainBead))?.id ?? tabs[0]?.id ?? "options";
  const current = tabs.find((t) => t.id === tab);
  // Hạt trầm: lưới các cỡ, hạt vẽ to nhỏ theo cỡ thật để khách so. Charm, hạt đá: dải cuộn ngang
  const sized = current?.group === "tram";
  const maxMm = Math.max(...(current?.beads.map((bead) => bead.sizeMm) ?? [1]));
  // Ở đây chỉ thêm từng hạt: chạm thì thêm một hạt, kéo thì thả vào chỗ muốn. Muốn dựng lại cả vòng thì bấm "Cài đặt lại"
  const shown = current?.beads ?? [];
  const shots = useBeadSnapshots(beads);

  return (
    <div className="flex min-w-0 flex-col gap-3 lg:gap-6">
      {/* Điện thoại: loại hạt, rồi cỡ hạt, tab nằm dưới cùng trong tầm ngón cái. Máy tính: tab, cỡ hạt, loại hạt */}
      <div role="group" aria-label="Nhóm hạt" className="order-last flex gap-1 overflow-x-auto rounded-lg bg-paper-2 p-1 [scrollbar-width:none] lg:order-first">
        {tabs.map((t) => (
          <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => setTab(t.id)} className={segment}>
            {t.label}
          </button>
        ))}
        <button type="button" aria-pressed={tab === "options"} onClick={() => setTab("options")} className={`${segment} lg:hidden`}>
          Tuỳ chọn
        </button>
      </div>

      {tab === "options" ? (
        <div className="max-h-[38dvh] overflow-y-auto lg:hidden">{options}</div>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <p className="hidden text-xs tracking-widest text-ink-3 uppercase lg:block">{sized ? "Chọn cỡ hạt · kéo hạt vào vòng" : "Kéo hạt vào vòng"}</p>
            {/* Các cỡ cùng một loại trầm nên mô tả chung ghi một lần */}
            {sized && shown[0]?.note && <p className="hidden text-sm text-ink-3 lg:block">{shown[0].note}</p>}
            <ul
              className={
                sized
                  ? "grid grid-cols-3 gap-2 lg:grid-cols-1 lg:gap-4"
                  : "-mx-(--page-gutter) flex snap-x scroll-px-(--page-gutter) gap-2 overflow-x-auto px-(--page-gutter) [scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-1 lg:gap-4 lg:overflow-visible lg:px-0"
              }
            >
              {shown.map((bead) => {
                const onTap = () => insert(bead.slug);
                // Hạt lớn nhất trong tab đầy khung, hạt nhỏ hơn thu theo tỉ lệ đường kính thật
                const scale = sized ? `${Math.max(50, Math.round((bead.sizeMm / maxMm) * 100))}%` : undefined;
                // Ảnh chụp chính hạt 3D lúc lưu ảnh vân ở CMS; chưa có thì ảnh hạt 3D chụp tạm từ vật liệu của khung 3D, chưa chụp xong thì chấm màu
                const src = bead.texture?.thumb ? `/api/bead-textures/${bead.texture.id}/thumb?v=${bead.texture.version}` : shots.get(bead.slug);
                const used = counts.get(bead.slug);
                return (
                  <li key={bead.slug} className={sized ? "min-w-0" : "w-28 flex-none snap-start lg:w-auto"}>
                    {/* Hạt đứng riêng như hạt thật có bóng đổ, nhãn mô tả treo bên cạnh. Máy tính: hạt ở mép phải, sát khung vòng,
                        để thấy rõ là kéo hạt sang vòng. Con trỏ hình bàn tay báo kéo được */}
                    <button
                      type="button"
                      onPointerDown={(e) => onBeadPointer(bead, e, onTap)}
                      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onTap())}
                      onContextMenu={(e) => e.preventDefault()}
                      className="group flex h-full w-full cursor-grab touch-pan-x flex-col items-center gap-2 rounded-lg border border-line bg-surface p-2.5 text-center select-none [-webkit-touch-callout:none] active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-50 aria-pressed:border-wood aria-pressed:bg-wood-soft lg:touch-none lg:flex-row-reverse lg:gap-0 lg:border-0 lg:bg-transparent lg:p-0 lg:text-left lg:aria-pressed:bg-transparent"
                    >
                      {/* Điện thoại: các cỡ đứng chung mặt sàn để so to nhỏ. Máy tính: hạt canh giữa theo đường nối nhãn cho cân */}
                      <span className={`relative flex size-11 flex-none justify-center lg:size-16 lg:items-center ${sized ? "items-end" : "items-center"}`}>
                        {/* Khung đúng cỡ hạt để bóng đổ bám sát dưới hạt; hạt nhấc lên khi rê chuột thì bóng loang ra */}
                        <span className={`relative flex items-center justify-center ${scale || src ? "size-full" : "size-4/5"}`} style={scale ? { width: scale, height: scale } : undefined}>
                          <span
                            aria-hidden
                            className="absolute -bottom-1 left-1/2 h-2 w-4/5 -translate-x-1/2 rounded-full bg-ink opacity-25 blur-sm transition-all duration-(--d-base) group-hover:w-full group-hover:opacity-15 motion-reduce:transition-none"
                          />
                          {src ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={src}
                              alt=""
                              width={64}
                              height={64}
                              loading="lazy"
                              decoding="async"
                              draggable={false}
                              className="relative size-full transition-transform duration-(--d-base) ease-(--ease-out) group-hover:-translate-y-1 motion-reduce:transition-none"
                            />
                          ) : (
                            <span
                              aria-hidden
                              className="relative size-full rounded-full transition-transform duration-(--d-base) ease-(--ease-out) group-hover:-translate-y-1 motion-reduce:transition-none"
                              style={{ background: bead.color }}
                            />
                          )}
                        </span>
                      </span>
                      {/* Dây nối từ nhãn sang hạt */}
                      <span aria-hidden className="hidden h-px w-4 flex-none bg-line-strong group-aria-pressed:bg-wood lg:block" />
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5 lg:rounded-lg lg:border lg:border-line lg:bg-surface lg:px-3 lg:py-2 lg:shadow-e1 lg:transition-colors lg:duration-(--d-fast) lg:group-hover:border-wood lg:group-aria-pressed:border-wood lg:group-aria-pressed:bg-wood-soft">
                        <span className="line-clamp-2 text-sm leading-tight font-medium tabular-nums">{sized ? `${bead.sizeMm} mm` : beadTitle(bead)}</span>
                        {!sized && bead.note && <span className="hidden text-xs text-ink-3 lg:line-clamp-2">{bead.note}</span>}
                        <span className="text-xs text-wood tabular-nums lg:text-sm">
                          {formatVnd(bead.priceVnd)}
                          <span className="hidden text-ink-3 lg:inline"> / hạt</span>
                        </span>
                        {/* Dòng số hạt đang dùng luôn giữ chỗ để các ô cao bằng nhau */}
                        <span className={`hidden text-xs text-ink-3 lg:block ${used ? "" : "lg:invisible"}`}>{used ? `Đang dùng ${used} hạt` : "\u00a0"}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
