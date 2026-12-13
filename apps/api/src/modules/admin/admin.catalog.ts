import { Router } from "express";
import { z } from "zod";
import { MovementType, Product3DModel, ProductStatus, ProductType, type Prisma } from "../../generated/prisma/client.js";
import { modelBody, readGlb } from "../../lib/model-file.js";
import { prisma } from "../../lib/prisma.js";
import { withLiveStock } from "../../lib/stock.js";
import { recordSlugChange } from "../../lib/redirects.js";
import { imageUrl, optionalImageUrl, optionalText, optionalUrl, pageQuery, slugField } from "../../lib/text.js";
import { HttpError } from "../../middleware/errors.js";
import { assertFeaturedRoom } from "./admin.home.js";

export const adminCatalogRouter = Router();

// ---- Danh mục sản phẩm

export const categoryInput = z.object({
  name: z.string().trim().min(2).max(120),
  slug: slugField,
  description: optionalText,
  guide: optionalText,
  position: z.number().int().min(0).default(0),
  metaTitle: optionalText,
  metaDescription: optionalText,
  noindex: z.boolean().default(false),
  ogTitle: optionalText,
  ogDescription: optionalText,
  ogImageUrl: optionalImageUrl,
});

adminCatalogRouter.get("/categories", async (_req, res) => {
  const data = await prisma.category.findMany({
    orderBy: [{ position: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: true } } },
  });
  res.json({ data });
});

adminCatalogRouter.get("/categories/:id", async (req, res) => {
  res.json({ data: await prisma.category.findUniqueOrThrow({ where: { id: req.params.id } }) });
});

adminCatalogRouter.post("/categories", async (req, res) => {
  res.status(201).json({ data: await prisma.category.create({ data: categoryInput.parse(req.body) }) });
});

adminCatalogRouter.put("/categories/:id", async (req, res) => {
  const input = categoryInput.parse(req.body);
  const before = await prisma.category.findUniqueOrThrow({ where: { id: req.params.id }, select: { slug: true } });
  const data = await prisma.category.update({ where: { id: req.params.id }, data: input });
  await recordSlugChange("category", before.slug, data.slug);
  res.json({ data });
});

adminCatalogRouter.delete("/categories/:id", async (req, res) => {
  const count = await prisma.product.count({ where: { categoryId: req.params.id } });
  if (count > 0) throw new HttpError(409, `Danh mục còn ${count} sản phẩm. Chuyển sản phẩm sang danh mục khác trước khi xoá.`, "IN_USE");
  await prisma.category.delete({ where: { id: req.params.id } });
  res.status(204).end();
});

// ---- Sản phẩm

const vnd = z.number().int().min(0).max(2_000_000_000);

export const productInput = z
  .object({
    name: z.string().trim().min(2).max(160),
    slug: slugField,
    // Kinh doanh, phát sinh (hộp ship, không bán) hoặc vòng xâu hạt
    type: z.enum(ProductType).default(ProductType.RETAIL),
    summary: optionalText,
    description: optionalText,
    usage: optionalText,
    specs: z
      .array(z.object({ label: z.string().trim().min(1), value: z.string().trim().min(1) }))
      .max(20)
      .default([]),
    priceVnd: vnd,
    compareAtPriceVnd: vnd.nullish().transform((value) => value || null),
    stock: z.number().int().min(0).max(100_000),
    origin: optionalText,
    featured: z.boolean().default(false),
    // Đơn có sản phẩm này cần đặt cọc, khi shop bật cọc theo sản phẩm ở Thông tin cửa hàng
    requiresDeposit: z.boolean().default(false),
    model3d: z.enum(Product3DModel).nullish().transform((value) => value ?? null),
    shopeeUrl: optionalUrl,
    tiktokUrl: optionalUrl,
    // Nháp ẩn; Sắp ra mắt, Tạm ngừng hiện nhưng chưa cho vào giỏ; Đang bán cho vào giỏ
    status: z.enum(ProductStatus),
    metaTitle: optionalText,
    metaDescription: optionalText,
    noindex: z.boolean().default(false),
    ogTitle: optionalText,
    ogDescription: optionalText,
    ogImageUrl: optionalImageUrl,
    categoryId: z.string().min(1),
    images: z
      .array(z.object({ url: imageUrl, alt: optionalText }))
      .max(12)
      .default([]),
  })
  .refine((value) => value.compareAtPriceVnd === null || value.compareAtPriceVnd > value.priceVnd, {
    path: ["compareAtPriceVnd"],
    message: "Giá gốc phải cao hơn giá bán, hoặc để trống.",
  });

// Giai đoạn đầu cho sửa thẳng tồn kho ở form, nhưng vẫn ghi sổ kho để biết số đổi lúc nào
const STOCK_NOTE = "Sửa tồn kho ở form sản phẩm";

export function productData(input: z.infer<typeof productInput>) {
  const { images, ...rest } = input;
  return {
    data: rest,
    images: images.map((image, position) => ({ ...image, position })),
  };
}

const listQuery = z.object({
  ...pageQuery,
  q: z.string().trim().optional(),
  status: z.enum(ProductStatus).optional(),
  category: z.string().optional(),
});

adminCatalogRouter.get("/products", async (req, res) => {
  const { page, limit, q, status, category } = listQuery.parse(req.query);
  const where: Prisma.ProductWhereInput = {
    ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { slug: { contains: q } }] } : {}),
    ...(status ? { status } : {}),
    ...(category ? { categoryId: category } : {}),
  };
  const [data, total] = await prisma.$transaction([
    prisma.product.findMany({
      where,
      // _count.packRuns: CMS ẩn nút xoá với sản phẩm đã đóng gói (sổ kho phải giữ)
      include: { category: { select: { name: true } }, images: { orderBy: { position: "asc" }, take: 1 }, _count: { select: { packRuns: true } } },
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.product.count({ where }),
  ]);
  res.json({ data: await withLiveStock(prisma, data), meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } });
});

adminCatalogRouter.get("/products/:id", async (req, res) => {
  const data = await prisma.product.findUniqueOrThrow({
    where: { id: req.params.id },
    include: { images: { orderBy: { position: "asc" } }, modelFile: modelInfo },
  });
  res.json({ data: (await withLiveStock(prisma, [data]))[0] });
});

// ---- File 3D .glb của sản phẩm. Thông tin file đi kèm GET /products/:id, nội dung đọc riêng
const modelInfo = { select: { fileName: true, size: true, updatedAt: true } } as const;

adminCatalogRouter.get("/products/:id/model", async (req, res) => {
  const model = await prisma.productModel.findUnique({ where: { productId: req.params.id } });
  if (!model) throw new HttpError(404, "Sản phẩm chưa có file 3D.", "NOT_FOUND");
  res.type("model/gltf-binary").setHeader("cache-control", "private, no-cache").send(Buffer.from(model.data));
});

adminCatalogRouter.put("/products/:id/model", modelBody, async (req, res) => {
  const product = await prisma.product.findUniqueOrThrow({ where: { id: String(req.params.id) }, select: { id: true } });
  const file = readGlb(req.body, req.query.name, "san-pham.glb");
  const saved = await prisma.productModel.upsert({ where: { productId: product.id }, update: file, create: { productId: product.id, ...file }, ...modelInfo });
  res.json({ data: saved });
});

adminCatalogRouter.delete("/products/:id/model", async (req, res) => {
  await prisma.productModel.deleteMany({ where: { productId: req.params.id } });
  res.status(204).end();
});

// Tạo sản phẩm, tồn kho ban đầu ghi sổ kho. Route tạo mới và nhập Excel dùng chung
export async function createProduct(tx: Prisma.TransactionClient, input: z.infer<typeof productInput>) {
  const { data, images } = productData(input);
  const product = await tx.product.create({ data: { ...data, stock: data.type === ProductType.CUSTOM ? 0 : data.stock, images: { create: images } } });
  if (product.stock > 0) await tx.stockMovement.create({ data: { type: MovementType.ADJUST, productId: product.id, quantity: product.stock, note: STOCK_NOTE } });
  return product;
}

adminCatalogRouter.post("/products", async (req, res) => {
  const input = productInput.parse(req.body);
  if (input.featured) await assertFeaturedRoom("products");
  res.status(201).json({ data: await prisma.$transaction((tx) => createProduct(tx, input)) });
});

adminCatalogRouter.put("/products/:id", async (req, res) => {
  const { data, images } = productData(productInput.parse(req.body));
  if (data.featured) await assertFeaturedRoom("products", req.params.id);
  const oldSlug = (await prisma.product.findUniqueOrThrow({ where: { id: req.params.id }, select: { slug: true } })).slug;
  const updated = await prisma.$transaction(async (tx) => {
    const before = await tx.product.findUniqueOrThrow({ where: { id: req.params.id }, select: { stock: true, unitCostVnd: true } });
    // Vòng xâu hạt không có tồn kho riêng, số bán được tính từ hạt
    const stock = data.type === ProductType.CUSTOM ? 0 : data.stock;
    const diff = stock - before.stock;
    if (diff !== 0) await tx.stockMovement.create({ data: { type: MovementType.ADJUST, productId: req.params.id, quantity: diff, unitCostVnd: before.unitCostVnd ?? 0, note: STOCK_NOTE } });
    // Ảnh gửi lên là danh sách đầy đủ theo thứ tự mới, nên thay toàn bộ
    return tx.product.update({ where: { id: req.params.id }, data: { ...data, stock, images: { deleteMany: {}, create: images } } });
  });
  await recordSlugChange("product", oldSlug, updated.slug);
  res.json({ data: updated });
});

// Còn hàng thì phải kiểm kho về 0 trước. Đơn cũ giữ tên, giá lúc đặt; sổ kho giữ dòng, mất liên kết;
// lịch sử đóng gói của sản phẩm bị xoá theo
adminCatalogRouter.delete("/products/:id", async (req, res) => {
  await prisma.$transaction(async (tx) => {
    const product = await tx.product.findUniqueOrThrow({ where: { id: req.params.id }, select: { id: true, name: true, stock: true, type: true } });
    if (product.type !== ProductType.CUSTOM && product.stock !== 0) {
      throw new HttpError(409, `"${product.name}" còn ${product.stock} trong kho. Kiểm kho về 0 (ghi hao hụt hoặc tặng) rồi mới xoá.`, "HAS_STOCK");
    }
    await tx.packRun.deleteMany({ where: { productId: product.id } });
    await tx.product.delete({ where: { id: product.id } });
  });
  res.status(204).end();
});
