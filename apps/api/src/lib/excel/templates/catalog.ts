import { categoryInput, createProduct, productInput } from "../../../modules/admin/admin.catalog.js";
import { prisma } from "../../prisma.js";
import { withLiveStock } from "../../stock.js";
import { CellError, defineTemplate, excelDateTime } from "../columns.js";
import { model3dLabel, productStatusLabel, productTypeLabel } from "../labels.js";

const lines = (text: unknown) =>
  String(text ?? "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

const seo = [
  { key: "metaTitle", header: "Tiêu đề SEO", type: "text" as const, value: (r: { metaTitle: string | null }) => r.metaTitle },
  { key: "metaDescription", header: "Mô tả SEO", type: "text" as const, width: 40, value: (r: { metaDescription: string | null }) => r.metaDescription },
  { key: "noindex", header: "Ẩn khỏi Google", type: "bool" as const, value: (r: { noindex: boolean }) => r.noindex },
];

const loadProducts = async () =>
  withLiveStock(prisma, await prisma.product.findMany({ include: { category: { select: { slug: true } }, images: { orderBy: { position: "asc" } } }, orderBy: [{ createdAt: "asc" }, { id: "asc" }] }));
type ProductRow = Awaited<ReturnType<typeof loadProducts>>[number];

export const productsTemplate = defineTemplate({
  path: "products",
  fileName: "san-pham",
  title: "sản phẩm",
  columns: [
    { key: "name", header: "Tên sản phẩm", type: "text", required: true, width: 32, value: (p: ProductRow) => p.name },
    { key: "slug", header: "Slug", type: "text", required: true, width: 28, note: "Chữ thường không dấu, nối bằng gạch ngang. Không trùng sản phẩm khác.", value: (p) => p.slug },
    { key: "category", header: "Danh mục (slug)", type: "text", required: true, note: "Slug danh mục đã có.", value: (p) => p.category.slug },
    { key: "type", header: "Loại", type: "enum", options: productTypeLabel, note: "Bỏ trống là Kinh doanh.", value: (p) => p.type },
    { key: "status", header: "Trạng thái", type: "enum", required: true, options: productStatusLabel, value: (p) => p.status },
    { key: "priceVnd", header: "Giá bán", type: "int", required: true, value: (p) => p.priceVnd },
    { key: "compareAtPriceVnd", header: "Giá gốc", type: "int", note: "Cao hơn giá bán, hoặc bỏ trống.", value: (p) => p.compareAtPriceVnd },
    { key: "stock", header: "Tồn kho", type: "int", note: "Khi nhập: tồn kho ban đầu, ghi vào sổ kho.", value: (p) => p.stock },
    { key: "unitCostVnd", header: "Giá vốn", type: "int", exportOnly: true, value: (p) => (p.unitCostVnd === null ? null : Math.round(p.unitCostVnd)) },
    { key: "summary", header: "Tóm tắt", type: "text", width: 40, value: (p) => p.summary },
    { key: "description", header: "Mô tả", type: "text", width: 50, value: (p) => p.description },
    { key: "usage", header: "Cách dùng", type: "text", width: 40, value: (p) => p.usage },
    { key: "specs", header: "Thông số", type: "text", width: 36, note: "Mỗi dòng một thông số dạng Tên: giá trị.", value: (p) => (Array.isArray(p.specs) ? (p.specs as { label: string; value: string }[]).map((s) => `${s.label}: ${s.value}`).join("\n") : null) },
    { key: "origin", header: "Xuất xứ", type: "text", value: (p) => p.origin },
    { key: "requiresDeposit", header: "Cần đặt cọc", type: "bool", value: (p) => p.requiresDeposit },
    { key: "model3d", header: "Mô hình 3D", type: "enum", options: model3dLabel, value: (p) => p.model3d },
    { key: "images", header: "Ảnh (URL)", type: "text", width: 50, note: "Mỗi dòng một URL ảnh đã tải lên CMS.", value: (p) => p.images.map((i) => i.url).join("\n") || null },
    { key: "shopeeUrl", header: "Link Shopee", type: "text", value: (p) => p.shopeeUrl },
    { key: "tiktokUrl", header: "Link TikTok", type: "text", value: (p) => p.tiktokUrl },
    ...seo,
    { key: "featured", header: "Nổi bật", type: "bool", exportOnly: true, note: "Đặt ở CMS, tối đa 4 sản phẩm.", value: (p) => p.featured },
    { key: "createdAt", header: "Ngày tạo", type: "datetime", exportOnly: true, value: (p) => excelDateTime(p.createdAt) },
  ],
  load: loadProducts,
  import: {
    guide: "mỗi dòng tạo một sản phẩm mới. Khoá trùng là slug.",
    keyColumn: "slug",
    prepare: async () => new Map((await prisma.category.findMany({ select: { id: true, slug: true } })).map((c) => [c.slug, c.id])),
    toInput: ([v], categories: Map<string, string>) => {
      const categoryId = categories.get(String(v.category));
      if (!categoryId) throw new CellError("category", `Không có danh mục slug "${v.category}".`);
      const specs = lines(v.specs).map((line) => {
        const at = line.indexOf(":");
        if (at < 1) throw new CellError("specs", `"${line}" cần dạng Tên: giá trị.`);
        return { label: line.slice(0, at).trim(), value: line.slice(at + 1).trim() };
      });
      return { ...v, stock: v.stock ?? 0, categoryId, specs, images: lines(v.images).map((url) => ({ url })), featured: false };
    },
    schema: productInput,
    key: (input) => input.slug,
    existing: async (slugs) => new Set((await prisma.product.findMany({ where: { slug: { in: slugs } }, select: { slug: true } })).map((p) => p.slug)),
    duplicateMessage: "Slug đã có sản phẩm khác dùng.",
    create: (tx, input) => createProduct(tx, input),
  },
});

const loadCategories = () => prisma.category.findMany({ include: { _count: { select: { products: true } } }, orderBy: [{ position: "asc" }, { name: "asc" }] });
type CategoryRow = Awaited<ReturnType<typeof loadCategories>>[number];

export const categoriesTemplate = defineTemplate({
  path: "categories",
  fileName: "danh-muc",
  title: "danh mục sản phẩm",
  columns: [
    { key: "name", header: "Tên danh mục", type: "text", required: true, width: 28, value: (c: CategoryRow) => c.name },
    { key: "slug", header: "Slug", type: "text", required: true, width: 28, value: (c) => c.slug },
    { key: "description", header: "Mô tả", type: "text", width: 50, value: (c) => c.description },
    { key: "guide", header: "Hướng dẫn chọn", type: "text", width: 40, value: (c) => c.guide },
    { key: "position", header: "Thứ tự", type: "int", value: (c) => c.position },
    ...seo,
    { key: "products", header: "Số sản phẩm", type: "int", exportOnly: true, value: (c) => c._count.products },
  ],
  load: loadCategories,
  import: {
    guide: "mỗi dòng tạo một danh mục mới. Khoá trùng là slug.",
    keyColumn: "slug",
    toInput: ([v]) => v,
    schema: categoryInput,
    key: (input) => input.slug,
    existing: async (slugs) => new Set((await prisma.category.findMany({ where: { slug: { in: slugs } }, select: { slug: true } })).map((c) => c.slug)),
    duplicateMessage: "Slug đã có danh mục khác dùng.",
    create: (tx, input) => tx.category.create({ data: input }),
  },
});
