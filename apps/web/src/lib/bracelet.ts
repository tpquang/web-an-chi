import type { Bead, BraceletRules } from "./api";

// Ảnh vân hạt đi qua bộ tối ưu ảnh của Next: ảnh gốc 1024 px khoảng 300 KB, hạt trên vòng chỉ cần 640 px.
// Next thu nhỏ một lần rồi giữ bản đã nén trong .next/cache/images, link có ?v= theo lần sửa nên cache lâu được.
// Trang thiết kế vòng tải trước đúng link này (preload) để three.js lấy lại từ cache trình duyệt
export const beadTextureUrl = (texture: Bead["textures"][number]) =>
  `/_next/image?url=${encodeURIComponent(`/api/bead-textures/${texture.id}?v=${texture.version}`)}&w=640&q=75`;

// Nhóm hạt: hạt trầm (gỗ), charm, hạt đá
export type BeadGroup = "tram" | "charm" | "da";

export function beadGroup(bead: Bead): BeadGroup {
  if (bead.kind === "CHARM") return "charm";
  // Phân theo bề mặt hạt: đá bóng là "stone", còn lại là gỗ trầm. Không dò theo tên chất liệu vì tên do shop tự đặt
  return bead.finish === "stone" ? "da" : "tram";
}

// Hạt trầm (không phải charm, hạt đá): loại dùng làm hạt chính của vòng ở form khởi tạo và thanh dựng lại vòng
export const isTramBead = (bead: Bead) => bead.kind === "BEAD" && beadGroup(bead) === "tram";

// Cỡ tay nhanh ở form khởi tạo và thanh dựng lại vòng (chủ shop chốt 12/2026). Số đo chỉ là mốc bắt đầu,
// vào thiết kế khách vẫn thêm bớt hạt cho vừa
export const WRIST_PRESETS = [
  { id: "adult", label: "Người lớn", cm: 15 },
  { id: "child", label: "Trẻ em", cm: 12 },
] as const;
export type WristPresetId = (typeof WRIST_PRESETS)[number]["id"];

// Cổ tay đang có gần mốc nào hơn thì thuộc cỡ đó
export const wristPreset = (wristCm: number) =>
  WRIST_PRESETS.reduce<(typeof WRIST_PRESETS)[number]>((a, b) => (Math.abs(b.cm - wristCm) < Math.abs(a.cm - wristCm) ? b : a), WRIST_PRESETS[0]);

// Hạt cho chuỗi 108 hạt: hạt trầm cùng loại, cỡ gần cỡ khuyên dùng nhất (bằng nhau thì cỡ nhỏ hơn)
export function malaBead(rules: BraceletRules, beads: Bead[], material?: string) {
  const target = rules.mala.recommendedSizeMm;
  return beads
    .filter((b) => isTramBead(b) && (!material || b.material === material))
    .sort((a, b) => Math.abs(a.sizeMm - target) - Math.abs(b.sizeMm - target) || a.sizeMm - b.sizeMm)[0];
}

// Chuỗi dùng hạt khác cỡ khuyên dùng: vẫn đặt được, chỉ nhắc. Bản ngắn cho dòng trạng thái, bản dài có chiều dài chuỗi
export function malaSizeNote(rules: BraceletRules, bead: Bead, long?: boolean) {
  const { beads, recommendedSizeMm: rec } = rules.mala;
  if (bead.sizeMm === rec) return null;
  return long
    ? `Chuỗi ${beads} hạt ${bead.sizeMm} mm dài khoảng ${cm(beads * bead.sizeMm)} cm, to và nặng tay hơn. Shop khuyên dùng hạt ${rec} mm, cỡ này vẫn đặt được.`
    : `Hạt ${bead.sizeMm} mm cho chuỗi ${beads} hạt hơi to và nặng tay, shop khuyên dùng ${rec} mm.`;
}

export type BeadTab = { id: string; label: string; group: BeadGroup; beads: Bead[] };

// Tab trong kho hạt: mỗi loại trầm một tab, bên dưới là các cỡ hạt từ nhỏ tới lớn; sau đó Charm, Hạt đá.
// Chỉ nhóm đang có hạt bán mới có tab, nên hạt shop tạm ẩn ở database tự mất tab (12/2026 chỉ còn trầm tốc)
export function beadTabs(beads: Bead[]): BeadTab[] {
  const tram = new Map<string, Bead[]>();
  for (const bead of beads) if (beadGroup(bead) === "tram") tram.set(bead.material, [...(tram.get(bead.material) ?? []), bead]);
  const tabs: BeadTab[] = [...tram].map(([material, list]) => ({
    id: `tram:${material}`,
    label: material,
    group: "tram",
    beads: [...list].sort((a, b) => a.sizeMm - b.sizeMm),
  }));
  const charms = beads.filter((bead) => beadGroup(bead) === "charm");
  if (charms.length) tabs.push({ id: "charm", label: "Charm", group: "charm", beads: charms });
  const stones = beads.filter((bead) => beadGroup(bead) === "da");
  if (stones.length) tabs.push({ id: "da", label: "Hạt đá", group: "da", beads: stones });
  return tabs;
}

// Hạt chủ và hạt tua của chuỗi 108 hạt: mỗi phần lấy hạt cùng loại trầm với hạt chính, đúng cỡ trong rules, thiếu cỡ thì
// lấy cỡ gần nhất. Cùng luật với accentLines ở apps/api/src/modules/bracelet/bracelet.service.ts, sửa thì sửa cả hai
export function accentLines(rules: BraceletRules, beads: Bead[], main: Bead | undefined) {
  if (!main) return [];
  const same = beads.filter((bead) => bead.kind === "BEAD" && bead.material === main.material);
  return rules.mala.accentBeads.map(({ name, sizeMm, count }) => {
    const bead = [...same].sort((a, b) => Math.abs(a.sizeMm - sizeMm) - Math.abs(b.sizeMm - sizeMm) || a.sizeMm - b.sizeMm)[0] ?? main;
    return { name, count, bead, vnd: bead.priceVnd * count };
  });
}

export type AccentLine = ReturnType<typeof accentLines>[number];

// "1 hạt chủ 8 mm, 6 hạt tua 6 mm"
export const accentText = (lines: AccentLine[]) => lines.map((l) => `${l.count} ${l.name.toLowerCase()} ${l.bead.sizeMm} mm`).join(", ");

// "20 hạt 8 mm, 2 hạt 10 mm, 1 charm": đếm hạt theo từng cỡ, để vòng so le nhiều cỡ vẫn ghi đúng
export function beadMix(beads: Bead[]) {
  const sizes = new Map<number, number>();
  let charms = 0;
  for (const bead of beads) {
    if (bead.kind === "BEAD") sizes.set(bead.sizeMm, (sizes.get(bead.sizeMm) ?? 0) + 1);
    else charms++;
  }
  const parts = [...sizes].sort((a, b) => a[0] - b[0]).map(([size, n]) => `${n} hạt ${size.toLocaleString("vi-VN")} mm`);
  return [...parts, ...(charms ? [`${charms} charm`] : [])].join(", ");
}

export const cm = (mm: number) => (mm / 10).toLocaleString("vi-VN", { maximumFractionDigits: 1 });

// Tên hạt bỏ phần cỡ ở cuối, vì cỡ đã chọn ở nút riêng
export const beadTitle = (bead: Bead) => bead.name.replace(/\s*\d+\s*mm$/i, "");
