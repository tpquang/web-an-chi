import { z } from "zod";
import { postCategoryInput, postData, postInput } from "../../../modules/admin/admin.blog.js";
import { pageInput } from "../../../modules/admin/admin.pages.js";
import { HttpError } from "../../../middleware/errors.js";
import { prisma } from "../../prisma.js";
import { CellError, defineTemplate, excelDateTime } from "../columns.js";
import { conversationStatusLabel, pageFormatLabel, publishStatusLabel, staffRoleLabel } from "../labels.js";

const seo = [
  { key: "metaTitle", header: "Tiêu đề SEO", type: "text" as const, value: (r: { metaTitle: string | null }) => r.metaTitle },
  { key: "metaDescription", header: "Mô tả SEO", type: "text" as const, width: 40, value: (r: { metaDescription: string | null }) => r.metaDescription },
  { key: "noindex", header: "Ẩn khỏi Google", type: "bool" as const, value: (r: { noindex: boolean }) => r.noindex },
];
const slugs = (text: unknown) =>
  String(text ?? "")
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean);

// ---- Bài viết
const loadPosts = () =>
  prisma.post.findMany({ include: { category: { select: { slug: true } }, products: { select: { slug: true } } }, orderBy: [{ createdAt: "asc" }, { id: "asc" }] });
type PostRow = Awaited<ReturnType<typeof loadPosts>>[number];

export const postsTemplate = defineTemplate({
  path: "posts",
  fileName: "bai-viet",
  title: "bài viết",
  columns: [
    { key: "title", header: "Tiêu đề", type: "text", required: true, width: 40, value: (p: PostRow) => p.title },
    { key: "slug", header: "Slug", type: "text", required: true, width: 30, value: (p) => p.slug },
    { key: "category", header: "Chủ đề (slug)", type: "text", required: true, value: (p) => p.category.slug },
    { key: "status", header: "Trạng thái", type: "enum", required: true, options: publishStatusLabel, value: (p) => p.status },
    { key: "publishedAt", header: "Ngày đăng", type: "datetime", note: "Bỏ trống thì đăng lúc nhập (khi Đang hiện).", value: (p) => excelDateTime(p.publishedAt) },
    { key: "authorName", header: "Tác giả", type: "text", required: true, value: (p) => p.authorName },
    { key: "excerpt", header: "Tóm tắt", type: "text", width: 40, value: (p) => p.excerpt },
    { key: "content", header: "Nội dung (Markdown)", type: "text", required: true, width: 60, value: (p) => p.content },
    { key: "coverUrl", header: "Ảnh bìa (URL)", type: "text", width: 30, value: (p) => p.coverUrl },
    { key: "coverAlt", header: "Mô tả ảnh bìa", type: "text", value: (p) => p.coverAlt },
    { key: "focusKeyword", header: "Từ khoá chính", type: "text", value: (p) => p.focusKeyword },
    { key: "products", header: "Sản phẩm liên quan (slug)", type: "text", width: 30, note: "Tối đa 3 slug, cách nhau dấu phẩy.", value: (p) => p.products.map((x) => x.slug).join(", ") || null },
    ...seo,
    { key: "featured", header: "Nổi bật", type: "bool", exportOnly: true, value: (p) => p.featured },
  ],
  load: loadPosts,
  import: {
    guide: "mỗi dòng tạo một bài viết. Khoá trùng là slug.",
    keyColumn: "slug",
    prepare: async () => ({
      categories: new Map((await prisma.postCategory.findMany({ select: { id: true, slug: true } })).map((c) => [c.slug, c.id])),
      products: new Map((await prisma.product.findMany({ select: { id: true, slug: true } })).map((p) => [p.slug, p.id])),
    }),
    toInput: ([v], { categories, products }: { categories: Map<string, string>; products: Map<string, string> }) => {
      const categoryId = categories.get(String(v.category));
      if (!categoryId) throw new CellError("category", `Không có chủ đề slug "${v.category}".`);
      const productIds = slugs(v.products).map((slug) => {
        const id = products.get(slug);
        if (!id) throw new CellError("products", `Không có sản phẩm slug "${slug}".`);
        return id;
      });
      // Ngày đăng đọc ra YYYY-MM-DD, schema cần ISO có múi giờ
      const publishedAt = v.publishedAt ? `${v.publishedAt}T08:00:00+07:00` : undefined;
      return { ...v, categoryId, productIds, publishedAt, featured: false };
    },
    schema: postInput,
    key: (input) => input.slug,
    existing: async (list) => new Set((await prisma.post.findMany({ where: { slug: { in: list } }, select: { slug: true } })).map((p) => p.slug)),
    duplicateMessage: "Slug đã có bài viết khác dùng.",
    create: (tx, input) => {
      const { products, ...data } = postData(input);
      return tx.post.create({ data: { ...data, products: { connect: products.set } } });
    },
  },
});

// ---- Chủ đề bài viết
const loadPostCategories = () => prisma.postCategory.findMany({ include: { _count: { select: { posts: true } } }, orderBy: [{ position: "asc" }, { name: "asc" }] });
type PostCategoryRow = Awaited<ReturnType<typeof loadPostCategories>>[number];

export const postCategoriesTemplate = defineTemplate({
  path: "post-categories",
  fileName: "chu-de",
  title: "chủ đề bài viết",
  columns: [
    { key: "name", header: "Tên chủ đề", type: "text", required: true, width: 28, value: (c: PostCategoryRow) => c.name },
    { key: "slug", header: "Slug", type: "text", required: true, width: 28, value: (c) => c.slug },
    { key: "description", header: "Mô tả", type: "text", width: 50, value: (c) => c.description },
    { key: "position", header: "Thứ tự", type: "int", value: (c) => c.position },
    ...seo,
    { key: "posts", header: "Số bài", type: "int", exportOnly: true, value: (c) => c._count.posts },
  ],
  load: loadPostCategories,
  import: {
    guide: "mỗi dòng tạo một chủ đề. Khoá trùng là slug.",
    keyColumn: "slug",
    toInput: ([v]) => v,
    schema: postCategoryInput,
    key: (input) => input.slug,
    existing: async (list) => new Set((await prisma.postCategory.findMany({ where: { slug: { in: list } }, select: { slug: true } })).map((c) => c.slug)),
    duplicateMessage: "Slug đã có chủ đề khác dùng.",
    create: (tx, input) => tx.postCategory.create({ data: input }),
  },
});

// ---- Trang tự soạn
const loadPages = () => prisma.page.findMany({ orderBy: [{ position: "asc" }, { title: "asc" }] });
type PageRow = Awaited<ReturnType<typeof loadPages>>[number];

export const pagesTemplate = defineTemplate({
  path: "pages",
  fileName: "trang",
  title: "trang tự soạn",
  columns: [
    { key: "title", header: "Tiêu đề", type: "text", required: true, width: 36, value: (p: PageRow) => p.title },
    { key: "slug", header: "Slug", type: "text", required: true, width: 26, value: (p) => p.slug },
    { key: "status", header: "Trạng thái", type: "enum", required: true, options: publishStatusLabel, value: (p) => p.status },
    { key: "format", header: "Định dạng", type: "enum", options: pageFormatLabel, value: (p) => p.format },
    { key: "summary", header: "Tóm tắt", type: "text", width: 40, value: (p) => p.summary },
    { key: "content", header: "Nội dung", type: "text", required: true, width: 60, value: (p) => p.content },
    { key: "showInFooter", header: "Hiện ở chân trang", type: "bool", value: (p) => p.showInFooter },
    { key: "position", header: "Thứ tự", type: "int", value: (p) => p.position },
    { key: "ctaLabel", header: "Chữ trên nút", type: "text", value: (p) => p.ctaLabel },
    { key: "ctaHref", header: "Link của nút", type: "text", value: (p) => p.ctaHref },
    { key: "focusKeyword", header: "Từ khoá chính", type: "text", value: (p) => p.focusKeyword },
    ...seo,
  ],
  load: loadPages,
  import: {
    guide: "mỗi dòng tạo một trang. Khoá trùng là slug.",
    keyColumn: "slug",
    toInput: ([v]) => v,
    schema: pageInput,
    key: (input) => input.slug,
    existing: async (list) => new Set((await prisma.page.findMany({ where: { slug: { in: list } }, select: { slug: true } })).map((p) => p.slug)),
    duplicateMessage: "Slug đã có trang khác dùng.",
    create: (tx, input) => tx.page.create({ data: input }),
  },
});

// ---- Câu trả lời mẫu ở hộp thư
const loadReplies = () => prisma.quickReply.findMany({ orderBy: { position: "asc" } });
type ReplyRow = Awaited<ReturnType<typeof loadReplies>>[number];
const replyInput = z.object({ title: z.string().trim().min(1, "Nhập tiêu đề.").max(80), body: z.string().trim().min(1, "Nhập nội dung.").max(2000) });

export const quickRepliesTemplate = defineTemplate({
  path: "inbox/quick-replies",
  fileName: "cau-tra-loi-mau",
  title: "câu trả lời mẫu",
  columns: [
    { key: "title", header: "Tiêu đề", type: "text", required: true, width: 26, value: (r: ReplyRow) => r.title },
    { key: "body", header: "Nội dung", type: "text", required: true, width: 70, value: (r) => r.body },
  ],
  load: loadReplies,
  import: {
    guide: "mỗi dòng thêm một câu trả lời mẫu vào cuối danh sách (tối đa 50 câu). Khoá trùng là tiêu đề.",
    keyColumn: "title",
    toInput: ([v]) => v,
    schema: replyInput,
    key: (input) => input.title.toLowerCase(),
    existing: async (titles) => new Set((await prisma.quickReply.findMany({ select: { title: true } })).map((r) => r.title.toLowerCase()).filter((t) => titles.includes(t))),
    duplicateMessage: "Đã có câu trả lời mẫu cùng tiêu đề.",
    create: async (tx, input) => {
      const count = await tx.quickReply.count();
      if (count >= 50) throw new HttpError(409, "Đã đủ 50 câu trả lời mẫu.", "LIMIT");
      return tx.quickReply.create({ data: { ...input, position: count } });
    },
  },
});

// ---- Chỉ xuất: hội thoại, nhân viên
const loadConversations = () => prisma.conversation.findMany({ include: { assignee: { select: { name: true } }, _count: { select: { messages: true } } }, orderBy: { lastMessageAt: "desc" } });
type ConversationRow = Awaited<ReturnType<typeof loadConversations>>[number];

export const inboxTemplate = defineTemplate({
  path: "inbox",
  fileName: "hoi-thoai",
  title: "hội thoại",
  columns: [
    { key: "name", header: "Tên khách", type: "text", width: 24, value: (c: ConversationRow) => c.name },
    { key: "phone", header: "Số điện thoại", type: "text", value: (c) => c.phone },
    { key: "status", header: "Trạng thái", type: "enum", options: conversationStatusLabel, value: (c) => c.status },
    { key: "assignee", header: "Người phụ trách", type: "text", value: (c) => c.assignee?.name },
    { key: "tags", header: "Thẻ", type: "text", value: (c) => c.tags.join(", ") || null },
    { key: "messages", header: "Số tin", type: "int", value: (c) => c._count.messages },
    { key: "lastMessage", header: "Tin cuối", type: "text", width: 40, value: (c) => c.lastMessage },
    { key: "lastMessageAt", header: "Lúc", type: "datetime", value: (c) => excelDateTime(c.lastMessageAt) },
    { key: "note", header: "Ghi chú nội bộ", type: "text", width: 30, value: (c) => c.note },
  ],
  load: loadConversations,
});

const loadStaff = () => prisma.staffUser.findMany({ orderBy: [{ role: "asc" }, { name: "asc" }] });
type StaffRow = Awaited<ReturnType<typeof loadStaff>>[number];

export const staffTemplate = defineTemplate({
  path: "staff",
  fileName: "nhan-vien",
  title: "tài khoản nhân viên",
  columns: [
    { key: "name", header: "Tên", type: "text", width: 24, value: (s: StaffRow) => s.name },
    { key: "email", header: "Email", type: "text", width: 28, value: (s) => s.email },
    { key: "role", header: "Vai trò", type: "enum", options: staffRoleLabel, value: (s) => s.role },
    { key: "permissions", header: "Quyền", type: "text", width: 50, value: (s) => (s.role === "OWNER" ? "Toàn quyền" : JSON.stringify(s.permissions ?? {})) },
    { key: "active", header: "Đang dùng", type: "bool", value: (s) => s.active },
    { key: "createdAt", header: "Ngày tạo", type: "datetime", value: (s) => excelDateTime(s.createdAt) },
  ],
  load: loadStaff,
});
