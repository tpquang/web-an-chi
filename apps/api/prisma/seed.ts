import "dotenv/config";
import { readFileSync } from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { receiveBatch } from "../src/lib/receive.js";
import { recordSlugChange } from "../src/lib/redirects.js";
import { syncCustomPrices } from "../src/lib/stock.js";
import { newSupplierCode } from "../src/lib/supplier-code.js";
import { seedHtmlPages } from "./seed-pages.js";
import {
  BatchStatus,
  MaterialGroup,
  MaterialKind,
  PrismaClient,
  PageFormat,
  Product3DModel,
  ProductStatus,
  ProductType,
  PublishStatus,
  type Prisma,
} from "../src/generated/prisma/client.js";

// Trạng thái sản phẩm trong file seed cũ (trước khi có ProductStatus 12/2026)
function legacyProductStatus(status: SampleData["products"][number]["status"] = "ACTIVE") {
  if (status === "PUBLISHED") return ProductStatus.ACTIVE;
  if (status === "ARCHIVED") return ProductStatus.DRAFT;
  return ProductStatus[status];
}

// Nạp dữ liệu seed chuẩn trong sample-data.json + sample-media/ vào database: sản phẩm, bài viết, đợt nhập chép từ
// production bằng scripts/pull-seed.sh (prisma/export-seed.ts), kèm danh mục, nguyên liệu, nhà cung cấp, chủ đề, ảnh
// mà ba phần này cần. Không sửa tay. Chạy lại nhiều lần được: bản ghi tìm theo slug, tên hoặc id ảnh.
//
// Luồng hàng: đợt nhập đưa nguyên liệu vào kho, đóng gói theo công thức (ProductComponent) mới ra thành phẩm.
// Vì vậy tồn kho không nằm trong file seed; đợt nhập có status RECEIVED thì seed nhập kho bằng đúng hàm CMS dùng.
// Cấu hình cửa hàng, trang chủ, SEO, hạt vòng không nằm trong file seed: seed không đụng tới.
//
// `npm run db:seed`           cập nhật theo file.
// `npm run db:seed:initial`   (deploy lần đầu) chỉ nạp khi database chưa có nguyên liệu, sản phẩm.
// `npm run db:seed:products`  chỉ nạp phần bán hàng: danh mục (kể cả gỡ removedCategories), nguyên liệu, gắn hạt, sản phẩm
//                             và ảnh của chúng. Không đụng đợt nhập, nhà cung cấp, tồn kho, bài viết, trang, cấu hình.
//                             Dùng cho production đã có dữ liệu thật: sudo SEED_PRODUCTS=1 bash scripts/update.sh
// `npm run db:seed:reset`     xoá sản phẩm, bài viết, đợt nhập và dữ liệu phát sinh (đơn, khách, chat, sổ kho, chi phí)
//                             rồi nạp lại. Giữ nhân viên, cấu hình, hạt vòng, ảnh trang chủ.

type Seo = { metaTitle?: string; metaDescription?: string; noindex?: boolean; ogTitle?: string; ogDescription?: string; ogImageUrl?: string };
type SampleData = {
  categories: ({ name: string; slug: string; description?: string; guide?: string; position?: number } & Seo)[];
  // Slug danh mục shop đã bỏ: xoá nếu không còn sản phẩm, còn sản phẩm thì giữ và báo. Lần db:pull-seed sau tự mất khoá này
  removedCategories?: string[];
  materials: { name: string; group: keyof typeof MaterialGroup; kind?: keyof typeof MaterialKind; beadMaterial?: string; unit: string; unitsPerKg?: number; markupPct?: number; note?: string }[];
  products: ({
    name: string;
    slug: string;
    category: string;
    type: keyof typeof ProductType;
    // Trạng thái bán. File chép trước 12/2026 còn PUBLISHED, ARCHIVED: đọc như ACTIVE, DRAFT (legacyProductStatus)
    status?: keyof typeof ProductStatus | "PUBLISHED" | "ARCHIVED";
    model3d?: keyof typeof Product3DModel;
    summary?: string;
    description?: string;
    usage?: string;
    specs?: { label: string; value: string }[];
    priceVnd: number;
    compareAtPriceVnd?: number;
    origin?: string;
    featured?: boolean;
    requiresDeposit?: boolean;
    shopeeUrl?: string;
    tiktokUrl?: string;
    images?: { url: string; alt?: string }[];
    components?: { material: string; quantity: number }[];
    // Slug cũ khi đổi tên sản phẩm: có sản phẩm mang slug cũ mà chưa có slug mới thì đổi slug, ghi redirect 308
    previousSlug?: string;
  } & Seo)[];
  // Gắn hạt vòng (Bead, theo slug) với nguyên liệu trong kho để vòng xâu sẵn có giá và trừ kho. Hạt chưa có thì bỏ qua
  beadLinks?: { bead: string; material: string }[];
  // Ghi đè một số khoá trong Setting, gộp vào giá trị đang có. VD: { "store": { "launchAt": null } } tắt chờ mở bán
  settingsPatch?: Record<string, Record<string, unknown>>;
  postCategories: ({ name: string; slug: string; description?: string; position?: number } & Seo)[];
  posts: ({
    title: string;
    slug: string;
    category: string;
    authorName: string;
    status?: keyof typeof PublishStatus;
    publishedAt?: string;
    excerpt?: string;
    content: string;
    coverUrl?: string;
    coverAlt?: string;
    focusKeyword?: string;
    featured?: boolean;
    products?: string[];
  } & Seo)[];
  suppliers?: { name: string; phone?: string; note?: string; active?: boolean }[];
  batches: {
    name: string;
    supplier?: string;
    status?: keyof typeof BatchStatus;
    orderedAt?: string;
    capitalVnd?: number;
    feePct?: number;
    note?: string;
    lines: { material: string; quantity: number; totalCostVnd: number; inputKg?: number; pricePerKgVnd?: number }[];
    extras?: { label: string; amountVnd: number; allocate?: boolean; note?: string }[];
    writeOffs?: { material: string; quantity: number; reason: string }[];
    plans?: { product: string; quantity: number }[];
  }[];
  media?: { id: string; mime: string; width: number; height: number; fileName?: string; file: string }[];
  // Trang tự soạn (bảo hành, đại lý, cộng tác viên): chỉ tạo khi chưa có, không ghi đè nội dung shop đã sửa.
  // Mẫu chưa có status thì để nháp vì số liệu còn [ô trống]
  pages?: ({
    title: string;
    slug: string;
    position: number;
    showInFooter: boolean;
    status?: keyof typeof PublishStatus;
    summary?: string;
    ctaLabel?: string;
    ctaHref?: string;
    focusKeyword?: string;
    content: string;
    // Thiếu là TEXT (văn bản thuần)
    format?: keyof typeof PageFormat;
  } & Seo)[];
};

const sample: SampleData = JSON.parse(readFileSync(new URL("./sample-data.json", import.meta.url), "utf8"));
const file = (name: string) => new Uint8Array(readFileSync(new URL(`./sample-media/${name}`, import.meta.url)));
const reset = process.argv.includes("--reset");
const productsOnly = process.argv.includes("--products");

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

// Thứ tự xoá theo khoá ngoại: sổ kho, đóng gói, đơn trước; sản phẩm, danh mục sau.
// Nguyên liệu không xoá vì hạt vòng và file 3D charm gắn vào nguyên liệu: chỉ đưa tồn kho, giá vốn về 0
async function resetAll() {
  await prisma.$transaction([
    prisma.stockMovement.deleteMany(),
    prisma.gift.deleteMany(),
    prisma.packRun.deleteMany(),
    prisma.purchaseBatch.deleteMany(),
    prisma.supplier.deleteMany(),
    prisma.orderItem.deleteMany(),
    prisma.order.deleteMany(),
    prisma.expense.deleteMany(),
    prisma.productComponent.deleteMany(),
    prisma.post.deleteMany(),
    prisma.postCategory.deleteMany(),
    prisma.product.deleteMany(),
    prisma.category.deleteMany(),
    prisma.material.updateMany({ data: { stock: 0, avgCostVnd: 0 } }),
    prisma.mediaImage.deleteMany(),
    // Dữ liệu khách: hội thoại (tin nhắn xoá theo) và hồ sơ khách
    prisma.conversation.deleteMany(),
    prisma.customer.deleteMany(),
  ]);
  console.log("Đã xoá sản phẩm, bài viết, đợt nhập, nhà cung cấp, ảnh sản phẩm và bài viết, đơn, chi phí, sổ kho, khách hàng, hội thoại.");
}

const seo = <T extends Seo>(row: T) => ({ ...row, noindex: row.noindex ?? false });

async function main() {
  if (reset && productsOnly) throw new Error("Không dùng --reset cùng --products.");
  if (reset) await resetAll();
  // Văn bản HTML (quy định, hợp đồng CTV) chỉ tạo khi chưa có, nên chạy cả khi --initial bỏ qua phần còn lại
  const htmlPages = productsOnly ? 0 : await seedHtmlPages(prisma);
  if (htmlPages > 0) console.log(`Tạo ${htmlPages} trang văn bản HTML.`);
  // Cài server lần đầu: chỉ nạp khi chưa có nguyên liệu và sản phẩm, để chạy lại deploy không ghi đè dữ liệu thật
  if (process.argv.includes("--initial") && ((await prisma.material.count()) > 0 || (await prisma.product.count()) > 0)) {
    console.log("Database đã có dữ liệu, bỏ qua dữ liệu ban đầu.");
    return;
  }

  for (const [key, patch] of productsOnly ? [] : Object.entries(sample.settingsPatch ?? {})) {
    const row = await prisma.setting.findUnique({ where: { key } });
    const current = row && typeof row.value === "object" && !Array.isArray(row.value) ? (row.value as Record<string, unknown>) : {};
    const value = { ...current, ...patch } as Prisma.InputJsonObject;
    await prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
  }

  // Ảnh trước: sản phẩm, bài viết trỏ tới ảnh theo id. Chỉ nạp sản phẩm thì chỉ lấy ảnh danh mục, sản phẩm đang dùng
  const catalogText = JSON.stringify([sample.categories, sample.products]);
  for (const m of (sample.media ?? []).filter((m) => !productsOnly || catalogText.includes(m.id))) {
    const image = file(m.file);
    const data = { image, mime: m.mime, width: m.width, height: m.height, size: image.length, fileName: m.fileName ?? null };
    await prisma.mediaImage.upsert({ where: { id: m.id }, update: data, create: { id: m.id, ...data } });
  }

  const categoryIds = new Map<string, string>();
  for (const category of sample.categories) {
    const data = seo(category);
    const { id } = await prisma.category.upsert({ where: { slug: category.slug }, update: data, create: data });
    categoryIds.set(category.slug, id);
  }
  for (const slug of sample.removedCategories ?? []) {
    const row = await prisma.category.findUnique({ where: { slug }, select: { id: true, _count: { select: { products: true } } } });
    if (!row) continue;
    if (row._count.products > 0) console.warn(`Giữ danh mục ${slug}: còn ${row._count.products} sản phẩm, chuyển sản phẩm sang danh mục khác rồi seed lại.`);
    else {
      await prisma.category.delete({ where: { id: row.id } });
      console.log(`Đã gỡ danh mục ${slug}.`);
    }
  }

  const materialIds = new Map<string, string>();
  for (const { group, kind = "GENERAL", ...material } of sample.materials) {
    const data = { ...material, group: MaterialGroup[group], kind: MaterialKind[kind] };
    const { id } = await prisma.material.upsert({ where: { name: material.name }, update: data, create: data });
    materialIds.set(material.name, id);
  }
  const materialId = (name: string, where: string) => {
    const id = materialIds.get(name);
    if (!id) throw new Error(`${where} dùng nguyên liệu chưa khai báo: ${name}`);
    return id;
  };

  // Trước sản phẩm: vòng xâu sẵn tính giá theo hạt gắn với nguyên liệu trong công thức
  for (const link of sample.beadLinks ?? []) {
    await prisma.bead.updateMany({ where: { slug: link.bead }, data: { materialId: materialId(link.material, `Hạt ${link.bead}`) } });
  }

  const productIds = new Map<string, string>();
  for (const { category, components = [], images = [], type, status, model3d, previousSlug, ...product } of sample.products) {
    if (previousSlug && previousSlug !== product.slug) {
      const [old, taken] = await Promise.all([
        prisma.product.findUnique({ where: { slug: previousSlug }, select: { id: true } }),
        prisma.product.findUnique({ where: { slug: product.slug }, select: { id: true } }),
      ]);
      if (old && !taken) {
        await prisma.product.update({ where: { id: old.id }, data: { slug: product.slug } });
        await recordSlugChange("product", previousSlug, product.slug);
      }
    }
    const recipe = components.map((c, position) => ({ materialId: materialId(c.material, `Sản phẩm ${product.slug}`), quantity: c.quantity, position }));
    const gallery = images.map((image, position) => ({ url: image.url, alt: image.alt ?? null, position }));
    const categoryId = categoryIds.get(category);
    if (!categoryId) throw new Error(`Sản phẩm ${product.slug} thuộc danh mục chưa khai báo: ${category}`);
    const data = { ...seo(product), type: ProductType[type], status: legacyProductStatus(status), model3d: model3d ? Product3DModel[model3d] : null, categoryId };
    // Tồn kho chỉ tăng qua đóng gói, seed lại không đụng tới tồn kho đang có
    const { id } = await prisma.product.upsert({
      where: { slug: product.slug },
      update: { ...data, components: { deleteMany: {}, create: recipe }, images: { deleteMany: {}, create: gallery } },
      create: { ...data, components: { create: recipe }, images: { create: gallery } },
    });
    productIds.set(product.slug, id);
  }

  if (productsOnly) {
    // Vòng xâu hạt lấy giá theo bảng giá hạt đang có trong database
    await syncCustomPrices(prisma);
    console.log(
      `Seed sản phẩm xong: ${sample.products.length} sản phẩm, ${sample.categories.length} danh mục, ${sample.materials.length} nguyên liệu. ` +
        "Không đụng đợt nhập, tồn kho, bài viết, cấu hình.",
    );
    return;
  }

  const postCategoryIds = new Map<string, string>();
  for (const category of sample.postCategories) {
    const data = seo(category);
    const { id } = await prisma.postCategory.upsert({ where: { slug: category.slug }, update: data, create: data });
    postCategoryIds.set(category.slug, id);
  }

  for (const { category, publishedAt, status = "PUBLISHED", products = [], ...post } of sample.posts) {
    const linked = products.flatMap((slug) => (productIds.has(slug) ? [{ id: productIds.get(slug)! }] : []));
    const data = { ...seo(post), status: PublishStatus[status], publishedAt: publishedAt ? new Date(publishedAt) : null, categoryId: postCategoryIds.get(category)! };
    await prisma.post.upsert({ where: { slug: post.slug }, update: { ...data, products: { set: linked } }, create: { ...data, products: { connect: linked } } });
  }

  for (const { status = "DRAFT", ...page } of sample.pages ?? []) {
    await prisma.page.upsert({ where: { slug: page.slug }, update: {}, create: { ...seo(page), status: PublishStatus[status] } });
  }

  // Mã cổng nhà cung cấp không nằm trong file seed: tạo mới ngẫu nhiên, xem trong CMS mục Nhà cung cấp
  const supplierIds = new Map<string, string>();
  for (const supplier of sample.suppliers ?? []) {
    const { id } = await prisma.supplier.upsert({ where: { name: supplier.name }, update: supplier, create: { ...supplier, code: newSupplierCode() }, select: { id: true } });
    supplierIds.set(supplier.name, id);
  }

  // Đợt đã có (cùng tên, nhà cung cấp, ngày đặt) thì bỏ qua, nên seed lại không nhập kho hai lần
  for (const { lines, extras = [], writeOffs = [], plans = [], status = "ORDERED", orderedAt, supplier, ...batch } of sample.batches) {
    const supplierId = supplier
      ? (supplierIds.get(supplier) ??
        (await prisma.supplier.upsert({ where: { name: supplier }, update: {}, create: { name: supplier, code: newSupplierCode() }, select: { id: true } })).id)
      : null;
    // Cùng cách CMS lưu: "YYYY-MM-DD" thành 00:00 UTC; file xuất ghi nguyên mốc thời gian
    const ordered = orderedAt ? new Date(orderedAt) : null;
    if (await prisma.purchaseBatch.findFirst({ where: { name: batch.name, supplierId, orderedAt: ordered }, select: { id: true } })) continue;
    const where = `Đợt nhập ${batch.name}`;
    const created = await prisma.purchaseBatch.create({
      data: {
        ...batch,
        supplierId,
        orderedAt: ordered,
        // Đợt đã nhận tạo ở trạng thái đã đặt rồi nhập kho bên dưới
        status: status === "RECEIVED" ? BatchStatus.ORDERED : BatchStatus[status],
        lines: { create: lines.map(({ material, ...line }, position) => ({ ...line, materialId: materialId(material, where), position })) },
        extras: { create: extras.map((extra, position) => ({ ...extra, position })) },
        writeOffs: { create: writeOffs.map(({ material, ...wo }, position) => ({ ...wo, materialId: materialId(material, where), position })) },
        plans: { create: plans.flatMap((p) => (productIds.has(p.product) ? [{ productId: productIds.get(p.product)!, quantity: p.quantity }] : [])) },
      },
    });
    if (status === "RECEIVED") await prisma.$transaction((tx) => receiveBatch(tx, created.id));
  }
  // Vòng xâu hạt (nếu có) lấy giá theo bảng giá hạt đang có trong database
  await syncCustomPrices(prisma);

  console.log(
    `Seed xong: ${sample.products.length} sản phẩm, ${sample.posts.length} bài viết, ${sample.batches.length} đợt nhập, kèm ${sample.categories.length} danh mục, ` +
      `${sample.materials.length} nguyên liệu, ${sample.suppliers?.length ?? 0} nhà cung cấp, ${sample.postCategories.length} chủ đề, ` +
      `${sample.pages?.length ?? 0} trang tự soạn, ${sample.media?.length ?? 0} ảnh.`,
  );
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
