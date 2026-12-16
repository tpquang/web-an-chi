import type { OrderStatus, PaymentMethod, PaymentStatus, ProductStatus, PublishStatus } from "./labels";

export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  guide?: string | null;
  position: number;
  metaTitle: string | null;
  metaDescription: string | null;
  // true: ẩn khỏi Google (noindex) và bỏ khỏi sitemap
  noindex: boolean;
  ogTitle: string | null;
  ogDescription: string | null;
  ogImageUrl: string | null;
  _count?: { products?: number; posts?: number };
};

export type ProductRow = {
  id: string;
  name: string;
  slug: string;
  priceVnd: number;
  stock: number;
  status: ProductStatus;
  featured: boolean;
  noindex: boolean;
  updatedAt: string;
  category: { name: string };
  _count?: { packRuns: number };
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  summary: string | null;
  description: string | null;
  usage: string | null;
  specs: { label: string; value: string }[] | null;
  type: import("./labels").ProductType;
  priceVnd: number;
  compareAtPriceVnd: number | null;
  stock: number;
  origin: string | null;
  featured: boolean;
  // Hàng đặt làm, giá trị cao: đơn có sản phẩm này cần đặt cọc (khi bật cọc theo sản phẩm)
  requiresDeposit: boolean;
  model3d: import("./labels").Product3DModel | null;
  // File .glb tải lên, chỉ có ở GET /products/:id. Lưu riêng qua /products/:id/model, không đi cùng form
  modelFile?: { fileName: string; size: number; updatedAt: string } | null;
  shopeeUrl: string | null;
  tiktokUrl: string | null;
  status: ProductStatus;
  metaTitle: string | null;
  metaDescription: string | null;
  // true: ẩn khỏi Google (noindex) và bỏ khỏi sitemap
  noindex: boolean;
  ogTitle: string | null;
  ogDescription: string | null;
  ogImageUrl: string | null;
  categoryId: string;
  images: { url: string; alt: string | null }[];
};

export type PostRow = {
  id: string;
  title: string;
  slug: string;
  status: PublishStatus;
  featured: boolean;
  publishedAt: string | null;
  updatedAt: string;
  noindex: boolean;
  authorName: string;
  category: { name: string };
};

export type Post = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  coverUrl: string | null;
  coverAlt: string | null;
  focusKeyword: string | null;
  ogTitle: string | null;
  ogDescription: string | null;
  ogImageUrl: string | null;
  authorName: string;
  status: PublishStatus;
  publishedAt: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  // true: ẩn khỏi Google (noindex) và bỏ khỏi sitemap
  noindex: boolean;
  categoryId: string;
  featured: boolean;
  productIds: string[];
};

// Trang tự soạn (bảo hành, đại lý...), hiện ở /<slug> trên web
export type ContentPage = {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  content: string;
  // TEXT: văn bản thuần như bài viết. HTML: văn bản có chương, điều, bảng (quy định, hợp đồng mẫu)
  format: "TEXT" | "HTML";
  status: PublishStatus;
  showInFooter: boolean;
  position: number;
  // "#chat": nút mở khung chat với shop
  ctaLabel: string | null;
  ctaHref: string | null;
  focusKeyword: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  noindex: boolean;
  ogTitle: string | null;
  ogDescription: string | null;
  ogImageUrl: string | null;
};
export type ContentPageRow = Pick<ContentPage, "id" | "title" | "slug" | "format" | "status" | "showInFooter" | "position" | "noindex"> & { updatedAt: string };

export type CustomerRow = {
  id: string;
  name: string;
  // null: khách tạo tài khoản bằng Google, chưa có số
  phone: string | null;
  email: string | null;
  address: string | null;
  marketingConsent: boolean;
  createdAt: string;
  spentVnd: number;
  lastOrderAt: string | null;
  _count: { orders: number };
};

export type OrderRow = {
  id: string;
  code: string;
  customerName: string;
  customerPhone: string;
  totalVnd: number;
  // Tiền cọc khách chuyển khoản trước, 0 là không cọc
  depositVnd: number;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  channel: import("./labels").SalesChannel;
  externalCode: string | null;
  createdAt: string;
  updatedAt: string;
  paidVnd: number;
  // Hạn chuyển khoản; quá hạn chưa nhận đủ thì hệ thống huỷ
  paymentDueAt: string | null;
  refundVnd: number;
  refundedAt: string | null;
  cancelReason: string | null;
  cancelledBy: import("./labels").CancelActor | null;
  carrier: string | null;
  trackingCode: string | null;
  _count: { items: number };
};

export type OrderEvent = {
  id: string;
  type: import("./labels").OrderEventType;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus | null;
  amountVnd: number | null;
  note: string | null;
  actor: string;
  createdAt: string;
};

// Số đơn mỗi tab ở danh sách đơn
export type OrderCounts = Record<"todo" | "payment" | "preorder" | "confirmed" | "shipping" | "refund", number>;

export type Order = OrderRow & {
  customerEmail: string | null;
  address: string;
  note: string | null;
  subtotalVnd: number;
  shippingVnd: number;
  shippingCostVnd: number;
  platformFeeVnd: number;
  paidAt: string | null;
  customerId: string | null;
  items: { id: string; productName: string; unitPriceVnd: number; unitCostVnd: number; quantity: number; product: { slug: string; requiresDeposit: boolean } | null; design: BraceletDesignSnapshot | null }[];
  events: OrderEvent[];
  // Do API tính: còn phải chuyển, trạng thái được chuyển tới, được huỷ, tiền hoàn gợi ý, đơn khác của khách theo trạng thái
  amountDue: number;
  next: OrderStatus[];
  canCancel: boolean;
  suggestedRefund: number;
  customerHistory: Partial<Record<OrderStatus, number>>;
};

// hasPassword: khách đã tạo tài khoản đăng nhập web
export type Customer = Omit<CustomerRow, "spentVnd" | "lastOrderAt" | "_count"> & { orders: OrderRow[]; hasPassword: boolean; google: boolean };

export type HomeLink = { label: string; href: string };
export type HomeBanner = { eyebrow: string; title: string; text: string; imageId: string | null; imageAlt: string; primary: HomeLink; secondary: HomeLink | null };
export type HomeSlide = { eyebrow: string; title: string; text: string; imageId: string | null; imageAlt: string; cta: HomeLink | null };
export type HomeConfig = { banner: HomeBanner; slides: HomeSlide[] };
export type FeaturedSummary = {
  products: { id: string; name: string; status: ProductStatus }[];
  posts: { id: string; title: string; status: PublishStatus }[];
  limit: { products: number; posts: number };
};

// Vòng tự thiết kế lưu kèm dòng đơn: đủ để thợ làm đúng vòng và chuẩn bị quà
export type BraceletDesignSnapshot = {
  beadDetails?: { slug: string; name: string; sizeMm: number }[];
  cordName?: string;
  fitName?: string;
  wristCm?: number;
  wraps?: number;
  accent?: boolean;
  // Hạt chủ và hạt tua theo cỡ (đơn từ 12/2026), kho trừ cả các hạt này
  accentBeads?: { role: string; slug: string; name: string; sizeMm: number; priceVnd: number; count: number }[];
  lengthMm?: number;
  gift?: { box?: boolean; wrap?: boolean; card?: string };
  note?: string;
};
