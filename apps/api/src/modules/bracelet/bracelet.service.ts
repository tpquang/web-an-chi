import { z } from "zod";
import { prisma } from "../../lib/prisma.js";

// Quy cách vòng tự thiết kế. Giá vòng chỉ gồm giá hạt và phí công; dây là vật tư tiêu hao, không tính vào giá
export const braceletRules = {
  // Cổ tay vòng đơn, nhỏ nhất vừa tay em bé (12/2026). Chuỗi 108 hạt có số hạt cố định nên web không cho chỉnh cổ tay
  wristCm: { min: 8, max: 25 },
  maxLengthMm: 300,
  minBeads: 8,
  // Giới hạn chung số hạt và charm trên một vòng, kể cả chuỗi. Vòng đơn còn bị giới hạn bởi maxLengthMm
  maxBeads: 200,
  // Chuỗi 108 hạt quấn 4 vòng: đúng 108 hạt trầm, gắn thêm vài charm.
  // accentBeads: tuỳ chọn hạt chủ và tua, 1 hạt chủ 8 mm và hai dây tua mỗi dây 3 hạt 6 mm, cùng loại trầm với hạt chính
  // (chủ shop chốt 12/2026). Tính giá và trừ kho đúng chừng này hạt. Web tính tạm tính cùng luật (accentLines ở lib/bracelet.ts)
  mala: {
    beads: 108,
    wraps: [4],
    maxCharms: 12,
    maxLengthMm: 1400,
    // Cỡ hạt khuyên dùng cho chuỗi: chọn chuỗi thì web tự đổi sang cỡ này, khách chủ động chọn cỡ khác vẫn đặt được,
    // web chỉ nhắc không khuyên dùng (chủ shop chốt 12/2026). API không kiểm cỡ hạt theo số này
    recommendedSizeMm: 6,
    accentBeads: [
      { name: "Hạt chủ", sizeMm: 8, count: 1 },
      { name: "Hạt tua", sizeMm: 6, count: 6 },
    ],
  },
  feeVnd: 0,
  leadTime: "Khoảng 2 tuần làm vòng, chưa tính thời gian giao",
  cords: [
    { id: "thun", name: "Dây thun" },
    { id: "du", name: "Dây dù thắt nút rút" },
    { id: "cuoc", name: "Dây cước bọc" },
  ],
  fits: [
    { id: "om", name: "Ôm tay", easeCm: 1 },
    { id: "vua", name: "Vừa tay", easeCm: 1.5 },
    { id: "rong", name: "Rộng", easeCm: 2 },
  ],
} as const;

type CordId = (typeof braceletRules.cords)[number]["id"];
type FitId = (typeof braceletRules.fits)[number]["id"];
const cordIds = braceletRules.cords.map((c) => c.id) as [CordId, ...CordId[]];
const fitIds = braceletRules.fits.map((f) => f.id) as [FitId, ...FitId[]];

export const braceletDesign = z
  .object({
    // Không ép độ dài theo cổ tay: khách xâu dư vòng cũng được, chỉ giữ trần số hạt để chặn dữ liệu rác
    beads: z.array(z.string().min(1).max(80)).min(1).max(braceletRules.maxBeads),
    cord: z.enum(cordIds),
    fit: z.enum(fitIds),
    wristCm: z.number().min(braceletRules.wristCm.min).max(braceletRules.wristCm.max),
    wraps: z.literal(4).optional(),
    // Chuỗi có hạt chủ và hai dây tua
    accent: z.boolean().optional(),
    // Ghi chú cho shop: hộp quà, bọc quà, thiệp kèm lời nhắn, yêu cầu khác. Chưa tính phí, shop báo khách nếu có
    gift: z
      .object({
        box: z.boolean().optional(),
        wrap: z.boolean().optional(),
        card: z.string().trim().max(200).optional(),
      })
      .optional(),
    note: z.string().trim().max(300).optional(),
  });

export type BraceletDesign = z.infer<typeof braceletDesign>;

export const beadSelect = {
  id: true,
  name: true,
  slug: true,
  kind: true,
  material: true,
  sizeMm: true,
  priceVnd: true,
  stockItem: { select: { stock: true } },
  color: true,
  finish: true,
  note: true,
} as const;

// Tồn kho hạt là tồn kho nguyên liệu tương ứng trong kho. Hạt chưa gắn nguyên liệu coi như hết
export async function activeBeads(slugs?: string[]) {
  const rows = await prisma.bead.findMany({
    where: { active: true, ...(slugs ? { slug: { in: slugs } } : {}) },
    orderBy: [{ position: "asc" }, { sizeMm: "asc" }],
    select: beadSelect,
  });
  return rows.map(({ stockItem, ...bead }) => ({ ...bead, stock: stockItem?.stock ?? 0 }));
}

type Bead = Awaited<ReturnType<typeof activeBeads>>[number];

export type TextureRef = { id: string; version: number; roughness: number; brightness: number };

// Các ảnh vân theo chất liệu, ảnh cũ nhất trước, không kèm dữ liệu ảnh. version đổi mỗi lần sửa để web tải lại
export async function beadTextures() {
  const rows = await prisma.beadTexture.findMany({ select: { id: true, material: true, roughness: true, brightness: true, updatedAt: true }, orderBy: { createdAt: "asc" } });
  const byMaterial = new Map<string, TextureRef[]>();
  for (const row of rows) {
    const ref = { id: row.id, version: row.updatedAt.getTime(), roughness: row.roughness, brightness: row.brightness };
    byMaterial.set(row.material, [...(byMaterial.get(row.material) ?? []), ref]);
  }
  return byMaterial;
}

// Hạt trầm chính: hạt loại BEAD xuất hiện nhiều nhất trên vòng
function mainBead(design: BraceletDesign, bySlug: Map<string, Bead>) {
  const counts = new Map<string, number>();
  for (const slug of design.beads) if (bySlug.get(slug)?.kind === "BEAD") counts.set(slug, (counts.get(slug) ?? 0) + 1);
  const slug = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
  return slug ? (bySlug.get(slug) ?? null) : null;
}

// Hạt chủ và hạt tua của chuỗi theo rules.mala.accentBeads: mỗi phần lấy hạt cùng loại trầm với hạt chính, đúng cỡ;
// loại trầm đó không có cỡ ấy thì lấy cỡ gần nhất. bySlug phải chứa mọi hạt đang bán, không chỉ hạt có trên vòng
export function accentLines(design: BraceletDesign, bySlug: Map<string, Bead>) {
  if (!design.wraps || !design.accent) return [];
  const main = mainBead(design, bySlug);
  if (!main) return [];
  const same = [...bySlug.values()].filter((bead) => bead.kind === "BEAD" && bead.material === main.material);
  return braceletRules.mala.accentBeads.map(({ name, sizeMm, count }) => {
    const bead = [...same].sort((a, b) => Math.abs(a.sizeMm - sizeMm) - Math.abs(b.sizeMm - sizeMm) || a.sizeMm - b.sizeMm)[0] ?? main;
    return { name, count, bead };
  });
}

// Số hạt mỗi loại cần để làm vòng, kể cả hạt chủ và hạt tua
export function countBeads(design: BraceletDesign, bySlug: Map<string, Bead>) {
  const counts = new Map<string, number>();
  for (const slug of design.beads) counts.set(slug, (counts.get(slug) ?? 0) + 1);
  for (const { bead, count } of accentLines(design, bySlug)) counts.set(bead.slug, (counts.get(bead.slug) ?? 0) + count);
  return counts;
}

// Giá một vòng: cộng giá từng hạt, hạt chủ và hạt tua, phí công. Hạt thiếu thì trả null để báo không còn bán
export function priceBracelet(design: BraceletDesign, bySlug: Map<string, Bead>) {
  let beadsVnd = 0;
  let lengthMm = 0;
  for (const slug of design.beads) {
    const bead = bySlug.get(slug);
    if (!bead) return null;
    beadsVnd += bead.priceVnd;
    lengthMm += bead.sizeMm;
  }
  for (const { bead, count } of accentLines(design, bySlug)) beadsVnd += bead.priceVnd * count;
  return { beadsVnd, lengthMm, unitPriceVnd: beadsVnd + braceletRules.feeVnd };
}

// Số vòng làm được tối đa theo tồn kho từng loại hạt, sau khi trừ phần các vòng khác trong giỏ đã giữ
export function maxBuildable(design: BraceletDesign, bySlug: Map<string, Bead>, reserved: Map<string, number>) {
  let max = Infinity;
  for (const [slug, count] of countBeads(design, bySlug)) {
    const left = (bySlug.get(slug)?.stock ?? 0) - (reserved.get(slug) ?? 0);
    max = Math.min(max, Math.floor(Math.max(0, left) / count));
  }
  return max === Infinity ? 0 : max;
}

export function braceletName(design: BraceletDesign, bySlug: Map<string, Bead>) {
  const main = mainBead(design, bySlug);
  if (design.wraps) return `Chuỗi ${braceletRules.mala.beads} hạt ${main ? `${main.material.toLowerCase()} ` : ""}quấn ${design.wraps} vòng${design.accent ? " có hạt chủ và tua" : ""}`;
  return `Vòng tự thiết kế ${main ? `${main.material.toLowerCase()} ` : ""}${design.beads.length} hạt`;
}

// Bản lưu vào đơn: đủ để thợ làm lại đúng vòng kể cả khi hạt đổi tên hay ngừng bán sau này.
// accentBeads: hạt chủ và hạt tua đã tính giá; kho trừ theo đúng danh sách này (stockSlugs)
export function designSnapshot(design: BraceletDesign, bySlug: Map<string, Bead>) {
  const accent = accentLines(design, bySlug);
  return {
    ...design,
    beadDetails: design.beads.map((slug) => {
      const bead = bySlug.get(slug)!;
      return { slug, name: bead.name, sizeMm: bead.sizeMm, priceVnd: bead.priceVnd };
    }),
    ...(accent.length
      ? { accentBeads: accent.map(({ name, count, bead }) => ({ role: name, slug: bead.slug, name: bead.name, sizeMm: bead.sizeMm, priceVnd: bead.priceVnd, count })) }
      : {}),
    cordName: braceletRules.cords.find((c) => c.id === design.cord)?.name,
    fitName: braceletRules.fits.find((f) => f.id === design.fit)?.name,
  };
}

// Slug từng hạt phải trừ kho của một vòng đã báo giá hoặc đã lưu trong đơn: hạt trên vòng rồi hạt chủ, hạt tua.
// Đơn cũ chưa có accentBeads thì chỉ có hạt trên vòng. Không phải vòng thì trả null
export function stockSlugs(design: unknown) {
  const d = design as { beads?: unknown; accentBeads?: unknown } | null;
  if (!Array.isArray(d?.beads)) return null;
  const slugs = d.beads.filter((slug): slug is string => typeof slug === "string");
  const accent: { slug?: unknown; count?: unknown }[] = Array.isArray(d.accentBeads) ? d.accentBeads : [];
  for (const { slug, count } of accent) if (typeof slug === "string" && typeof count === "number") for (let i = 0; i < count; i++) slugs.push(slug);
  return slugs;
}
