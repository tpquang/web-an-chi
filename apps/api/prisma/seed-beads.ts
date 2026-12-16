import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { customBraceletPrice } from "../src/lib/pricing.js";
import { BatchStatus, BeadKind, MaterialGroup, MaterialKind, MovementType, PrismaClient, ProductType } from "../src/generated/prisma/client.js";

// Bảng hạt trang thiết kế vòng, chủ shop chốt 16/12/2026: chỉ bán trầm tốc, chia theo cỡ.
// Chạy: npm run db:seed:beads -w @an-chi/api. Production: sudo SEED_BEADS=1 bash scripts/update.sh
//
// Mỗi lần chạy đưa database về đúng bảng dưới:
// - Hạt trầm tốc 6, 8, 10 mm: giá bán, đang bán, gắn nguyên liệu trong kho (thiếu thì tạo).
// - Nguyên liệu của hạt: giá vốn bình quân và tồn kho. Tồn kho lệch bảng thì ghi một dòng sổ kho ADJUST cho phần chênh,
//   nên chạy lại sau khi đã bán cũng đưa tồn kho về số trong bảng.
// - Hạt khác (trầm sánh, trầm chìm, hạt đá, charm) tạm ẩn: active=false, không xoá để đơn cũ, ảnh vân, file 3D còn nguyên
//   và bật lại được.
// Không đụng sản phẩm (kể cả vòng xâu sẵn tính giá theo hạt), đợt nhập, đơn. Chỉ in cảnh báo khi chúng lệch bảng mới
const MATERIAL = "Trầm tốc";
const NOTE = "Đặt tồn kho theo bảng hạt trầm tốc 16/12/2026";
const BEADS = [
  // stockItem: tên nguyên liệu trong kho, chỉ dùng khi hạt chưa gắn nguyên liệu
  { sizeMm: 6, stock: 280, costVnd: 10_000, priceVnd: 15_000, stockItem: "Hạt trầm 6li10k" },
  { sizeMm: 8, stock: 100, costVnd: 23_000, priceVnd: 35_000, stockItem: "Hạt trầm 8li23k" },
  { sizeMm: 10, stock: 50, costVnd: 35_000, priceVnd: 55_000, stockItem: "Hạt trầm 10li35k" },
];
// Màu dựng 3D khi chưa có ảnh vân, chỉ dùng khi phải tạo hạt mới
const NEW_BEAD = { color: "#6B4428", finish: "wood", note: "Trầm tốc tự nhiên, vân dầu nâu vàng." }; // allow-color

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const n = (value: number) => value.toLocaleString("vi-VN");
const slugOf = (sizeMm: number) => `tram-toc-${sizeMm}mm`;

async function main() {
  for (const [position, row] of BEADS.entries()) {
    const slug = slugOf(row.sizeMm);
    const line = await prisma.$transaction(async (tx) => {
      const bead = await tx.bead.findUnique({ where: { slug } });
      const material =
        (bead?.materialId ? await tx.material.findUnique({ where: { id: bead.materialId } }) : null) ??
        (await tx.material.findUnique({ where: { name: row.stockItem } })) ??
        (await tx.material.create({ data: { name: row.stockItem, group: MaterialGroup.BEAD, kind: MaterialKind.BEAD, beadMaterial: MATERIAL, unit: "hạt" } }));
      const diff = row.stock - material.stock;
      if (diff !== 0) {
        await tx.stockMovement.create({ data: { type: MovementType.ADJUST, materialId: material.id, quantity: diff, unitCostVnd: row.costVnd, note: NOTE } });
      }
      await tx.material.update({ where: { id: material.id }, data: { stock: { increment: diff }, avgCostVnd: row.costVnd, beadMaterial: MATERIAL } });
      const data = { name: `${MATERIAL} ${row.sizeMm}mm`, kind: BeadKind.BEAD, material: MATERIAL, sizeMm: row.sizeMm, priceVnd: row.priceVnd, materialId: material.id, active: true, position };
      await tx.bead.upsert({ where: { slug }, update: data, create: { ...data, slug, ...NEW_BEAD } });
      return (
        `${data.name} (${material.name}): giá ${n(bead?.priceVnd ?? 0)} → ${n(row.priceVnd)} đ, ` +
        `tồn ${n(material.stock)} → ${n(row.stock)} hạt, giá vốn ${n(Math.round(material.avgCostVnd))} → ${n(row.costVnd)} đ${bead ? "" : " (tạo mới)"}`
      );
    });
    console.log(line);
  }

  const keep = BEADS.map((row) => slugOf(row.sizeMm));
  const hidden = await prisma.bead.findMany({ where: { slug: { notIn: keep }, active: true }, select: { name: true } });
  await prisma.bead.updateMany({ where: { slug: { notIn: keep }, active: true }, data: { active: false } });
  console.log(hidden.length ? `Tạm ẩn ${hidden.length} hạt: ${hidden.map((b) => b.name).join(", ")}.` : "Không còn hạt nào khác đang bán.");

  // Vòng xâu sẵn tính giá theo bảng giá hạt: seed không đổi giá sản phẩm, chỉ báo để chủ shop quyết
  const custom = await prisma.product.findMany({
    where: { type: ProductType.CUSTOM },
    select: { slug: true, priceVnd: true, components: { select: { quantity: true, material: { select: { beads: { select: { priceVnd: true }, take: 1 } } } } } },
  });
  for (const p of custom) {
    const next = customBraceletPrice(p.components);
    if (next !== p.priceVnd) {
      console.warn(
        `Lưu ý: vòng xâu sẵn "${p.slug}" đang giá ${n(p.priceVnd)} đ, theo giá hạt mới là ${n(next)} đ. ` +
          "Seed này không đổi giá sản phẩm, nhưng lần Nhập kho hoặc seed sản phẩm tới sẽ tự tính lại (syncCustomPrices).",
      );
    }
  }
  // Đợt nhập chưa nhập kho có hạt này: bấm Nhập kho sẽ cộng thêm vào tồn kho vừa đặt
  const planned = await prisma.purchaseLine.findMany({
    where: { batch: { status: { not: BatchStatus.RECEIVED } }, material: { beads: { some: { slug: { in: keep } } } } },
    select: { quantity: true, batch: { select: { name: true } }, material: { select: { name: true } } },
  });
  for (const l of planned) {
    console.warn(`Lưu ý: đợt nhập "${l.batch.name}" chưa nhập kho có ${n(l.quantity)} ${l.material.name}. Bấm Nhập kho đợt này sẽ cộng thêm vào tồn kho vừa đặt.`);
  }
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
