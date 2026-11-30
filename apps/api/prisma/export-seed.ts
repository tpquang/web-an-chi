import "dotenv/config";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.js";

// Xuất dữ liệu đang có trong database ra sample-data.json + sample-media/ để làm dữ liệu seed chuẩn.
// Thường chạy qua scripts/pull-seed.sh: bản sao database production đã nạp vào database tạm rồi chạy file này.
//
// Chỉ xuất sản phẩm, bài viết, trang tự soạn, đợt nhập và những gì ba phần này cần để nạp được: danh mục, nguyên liệu (công thức,
// dòng đợt nhập), nhà cung cấp, chủ đề bài viết, ảnh mà sản phẩm, bài viết, danh mục đang dùng.
// Không xuất dữ liệu phát sinh: khách, đơn, chat, nhân viên, sổ kho, đóng gói, chi phí, tồn kho, mã cổng nhà cung cấp.
// Không xuất cấu hình (cửa hàng, trang chủ, SEO), hạt vòng, ảnh vân, file 3D: database dev tự giữ, sửa ở CMS.
// Ảnh giữ nguyên id vì link ảnh (/api/media/<id>) trỏ theo id.

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const dataFile = new URL("./sample-data.json", import.meta.url);
const mediaDir = new URL("./sample-media/", import.meta.url);

const EXT: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png", "image/avif": "avif", "image/gif": "gif" };
const ext = (mime: string) => EXT[mime] ?? "bin";
// Bỏ trường rỗng cho file JSON gọn, dễ đọc khi review
const clean = <T extends Record<string, unknown>>(row: T) =>
  Object.fromEntries(Object.entries(row).filter(([, v]) => v !== null && v !== undefined && !(Array.isArray(v) && v.length === 0))) as T;
// Id ảnh trong link /api/media/<id> hoặc /api/v1/media/<id>, kể cả ảnh chèn trong nội dung bài
const mediaIds = (text: string | null | undefined) => [...(text ?? "").matchAll(/\/api\/(?:v1\/)?media\/([a-z0-9]+)/g)].map((m) => m[1]);

async function main() {
  rmSync(mediaDir, { recursive: true, force: true });
  mkdirSync(mediaDir, { recursive: true });

  // Trang tự soạn: production chưa có trang nào thì giữ mẫu đang có trong file (bảo hành, đại lý, cộng tác viên)
  const previous = existsSync(dataFile) ? JSON.parse(readFileSync(dataFile, "utf8")) : {};
  const [categories, materials, products, postCategories, posts, suppliers, batches, pages, linkedBeads] = await Promise.all([
    prisma.category.findMany({ orderBy: [{ position: "asc" }, { name: "asc" }] }),
    prisma.material.findMany({ orderBy: [{ group: "asc" }, { name: "asc" }] }),
    prisma.product.findMany({
      orderBy: { createdAt: "asc" },
      include: { category: { select: { slug: true } }, images: { orderBy: { position: "asc" } }, components: { orderBy: { position: "asc" }, include: { material: { select: { name: true } } } } },
    }),
    prisma.postCategory.findMany({ orderBy: [{ position: "asc" }, { name: "asc" }] }),
    prisma.post.findMany({ orderBy: { createdAt: "asc" }, include: { category: { select: { slug: true } }, products: { select: { slug: true } } } }),
    prisma.supplier.findMany({ orderBy: { name: "asc" } }),
    prisma.purchaseBatch.findMany({
      orderBy: { createdAt: "asc" },
      include: {
        supplier: { select: { name: true } },
        lines: { orderBy: { position: "asc" }, include: { material: { select: { name: true } } } },
        extras: { orderBy: { position: "asc" } },
        writeOffs: { orderBy: { position: "asc" }, include: { material: { select: { name: true } } } },
        plans: { include: { product: { select: { slug: true } } } },
      },
    }),
    prisma.page.findMany({ orderBy: [{ position: "asc" }, { title: "asc" }] }),
    // Chỉ lấy liên kết hạt với nguyên liệu (cần cho giá vòng xâu sẵn), không lấy bảng hạt
    prisma.bead.findMany({ where: { materialId: { not: null } }, orderBy: { slug: "asc" }, select: { slug: true, stockItem: { select: { name: true } } } }),
  ]);

  const usedMedia = new Set([
    ...categories.flatMap((c) => mediaIds(c.ogImageUrl)),
    ...products.flatMap((p) => [...p.images.flatMap((i) => mediaIds(i.url)), ...mediaIds(p.ogImageUrl), ...mediaIds(p.description), ...mediaIds(p.usage)]),
    ...postCategories.flatMap((c) => mediaIds(c.ogImageUrl)),
    ...posts.flatMap((p) => [...mediaIds(p.coverUrl), ...mediaIds(p.ogImageUrl), ...mediaIds(p.content)]),
    ...pages.flatMap((p) => [...mediaIds(p.ogImageUrl), ...mediaIds(p.content)]),
  ]);
  const media = await prisma.mediaImage.findMany({ where: { id: { in: [...usedMedia] } }, orderBy: { createdAt: "asc" } });

  const data = {
    _note:
      "Dữ liệu seed chuẩn: sản phẩm, bài viết, đợt nhập chép từ production bằng npm run db:pull-seed (scripts/pull-seed.sh). Không sửa tay: " +
      "sửa trên CMS production rồi chạy lại lệnh. Không chứa dữ liệu phát sinh (khách, đơn, chat, nhân viên, sổ kho, chi phí, tồn kho) " +
      "và cấu hình cửa hàng, trang chủ, SEO, hạt vòng. Ảnh nằm ở sample-media/, giữ nguyên id.",
    exportedAt: new Date().toISOString(),
    categories: categories.map(({ id, createdAt, updatedAt, ...c }) => clean(c)),
    materials: materials.map(({ id, stock, avgCostVnd, createdAt, updatedAt, ...m }) => clean(m)),
    products: products.map(({ id, categoryId, category, images, components, unitCostVnd, stock, createdAt, updatedAt, ...p }) =>
      clean({
        ...p,
        category: category.slug,
        images: images.map((i) => clean({ url: i.url, alt: i.alt })),
        components: components.map((c) => ({ material: c.material.name, quantity: c.quantity })),
      }),
    ),
    postCategories: postCategories.map(({ id, createdAt, updatedAt, ...c }) => clean(c)),
    posts: posts.map(({ id, categoryId, category, products: linked, createdAt, updatedAt, publishedAt, ...p }) =>
      clean({ ...p, category: category.slug, publishedAt: publishedAt?.toISOString(), products: linked.map((x) => x.slug) }),
    ),
    suppliers: suppliers.map(({ id, code, createdAt, updatedAt, ...s }) => clean(s)),
    batches: batches.map((b) =>
      clean({
        name: b.name,
        supplier: b.supplier?.name,
        status: b.status,
        orderedAt: b.orderedAt?.toISOString(),
        capitalVnd: b.capitalVnd,
        feePct: b.feePct || undefined,
        note: b.note,
        lines: b.lines.map((l) => clean({ material: l.material.name, quantity: l.quantity, totalCostVnd: l.totalCostVnd, inputKg: l.inputKg, pricePerKgVnd: l.pricePerKgVnd })),
        extras: b.extras.map((e) => clean({ label: e.label, amountVnd: e.amountVnd, allocate: e.allocate, note: e.note })),
        writeOffs: b.writeOffs.map((w) => ({ material: w.material.name, quantity: w.quantity, reason: w.reason })),
        plans: b.plans.map((p) => ({ product: p.product.slug, quantity: p.quantity })),
      }),
    ),
    media: media.map((m) => {
      const file = `${m.id}.${ext(m.mime)}`;
      writeFileSync(new URL(file, mediaDir), m.image);
      return clean({ id: m.id, mime: m.mime, width: m.width, height: m.height, fileName: m.fileName, file });
    }),
    pages: pages.length > 0 ? pages.map(({ id, createdAt, updatedAt, ...p }) => clean(p)) : (previous.pages ?? []),
    beadLinks: linkedBeads.length > 0 ? linkedBeads.map((b) => ({ bead: b.slug, material: b.stockItem!.name })) : (previous.beadLinks ?? []),
    // Không xuất cấu hình; phần ghi đè cố ý (VD tắt chờ mở bán) giữ nguyên từ file cũ
    ...(previous.settingsPatch ? { settingsPatch: previous.settingsPatch } : {}),
  };

  writeFileSync(dataFile, JSON.stringify(data, null, 2) + "\n");
  console.log(
    `Đã xuất: ${products.length} sản phẩm, ${posts.length} bài viết, ${batches.length} đợt nhập, kèm ${categories.length} danh mục, ` +
      `${materials.length} nguyên liệu, ${suppliers.length} nhà cung cấp, ${postCategories.length} chủ đề, ${media.length} ảnh.`,
  );
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
