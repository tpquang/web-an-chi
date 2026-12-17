import "server-only";

const API_URL = process.env.API_URL ?? "http://localhost:4000";
const REVALIDATE_SECONDS = 60;
// Mọi fetch có cache mang thẻ này. CMS lưu xong thì API gọi /api/revalidate để xoá ngay, không chờ hết 60 giây
export const API_CACHE_TAG = "api";
// Quá thời gian này thì coi BE lỗi để trang trả 500 thay vì treo
const TIMEOUT_MS = 8000;

// Mô hình 3D dựng sẵn, khớp enum Product3DModel ở API
export type Product3DModel = "ROUND_BOX" | "INCENSE_BOX";

export type Image = { id: string; url: string; alt: string | null };
export type Spec = { label: string; value: string };

export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  guide: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  noindex: boolean;
  ogTitle: string | null;
  ogDescription: string | null;
  ogImageUrl: string | null;
  updatedAt: string;
  _count?: { products: number };
};

// Danh mục, chủ đề chưa có gì để xem thì không đặt link trong menu: trang rỗng làm khách hụt và đang noindex.
// API cũ không trả _count thì coi như có
export const hasProducts = (category: Pick<Category, "_count">) => (category._count?.products ?? 1) > 0;
export const hasPosts = (topic: Pick<PostCategory, "_count">) => (topic._count?.posts ?? 1) > 0;

export type ProductStatus = "COMING_SOON" | "ACTIVE" | "PAUSED";

export type Product = {
  id: string;
  name: string;
  slug: string;
  summary: string | null;
  description: string | null;
  usage: string | null;
  specs: Spec[] | null;
  priceVnd: number;
  compareAtPriceVnd: number | null;
  stock: number;
  origin: string | null;
  featured: boolean;
  // Web chỉ nhận sản phẩm đã đăng. ACTIVE cho vào giỏ; COMING_SOON, PAUSED hiện nhãn, chưa cho vào giỏ
  // (API báo lỗi dòng COMING_SOON, PAUSED nếu món đó vẫn nằm trong giỏ). Đọc qua lib/product-status.ts
  status: ProductStatus;
  model3d: Product3DModel | null;
  // File .glb tải lên từ CMS; updatedAt làm phiên bản trong link (productModelHref)
  modelFile: { updatedAt: string } | null;
  shopeeUrl: string | null;
  tiktokUrl: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  noindex: boolean;
  ogTitle: string | null;
  ogDescription: string | null;
  ogImageUrl: string | null;
  updatedAt: string;
  category: { id: string; name: string; slug: string };
  images: Image[];
};

export type PostSummary = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  coverUrl: string | null;
  authorName: string;
  publishedAt: string;
  noindex: boolean;
  updatedAt: string;
  category: { name: string; slug: string };
};

export type Post = PostSummary & {
  content: string;
  coverAlt: string | null;
  ogTitle: string | null;
  ogDescription: string | null;
  ogImageUrl: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  products: Product[];
};

export type PostCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  noindex: boolean;
  ogTitle: string | null;
  ogDescription: string | null;
  ogImageUrl: string | null;
  updatedAt: string;
  _count?: { posts: number };
};

export type Store = {
  name: string;
  phone: string;
  email: string;
  address: string;
  openingHours?: string;
  shopeeUrl?: string;
  tiktokUrl?: string;
  facebookUrl?: string;
  zaloUrl?: string;
  youtubeUrl?: string;
  shipping: { flatFeeVnd: number; freeFromVnd: number | null; eta: string };
  returnPolicy: string;
  // Bật tắt ở CMS > Cài đặt cửa hàng. Chưa lưu lần nào thì coi như bật
  preorderEnabled?: boolean;
  // Giờ mở bán (ISO). Trống là đã mở bán. Đọc qua lib/launch.ts
  launchAt?: string | null;
  // Trước giờ mở bán chuyển trang sản phẩm về /countdown (proxy.ts tự đọc)
  countdownRedirect?: boolean;
  bank?: { bankName: string; accountNumber: string; accountName: string };
  // Đặt cọc theo điều kiện và hạn chuyển khoản, cho trang chính sách
  deposit?: { enabled: boolean; percent: number; forCustom: boolean; forPreorder: boolean; forMarked: boolean; minOrderVnd: number | null };
  paymentHoldHours?: number;
};

export type Paged<T> = { data: T[]; meta: { page: number; limit: number; total: number; totalPages: number } };

export type OrderSummary = {
  code: string;
  createdAt: string;
  status: import("./order").OrderStatus;
  paymentMethod: "COD" | "BANK_TRANSFER";
  paymentStatus: "UNPAID" | "DEPOSITED" | "PAID" | "REFUNDED";
  subtotalVnd: number;
  shippingVnd: number;
  totalVnd: number;
  // Tiền cọc chuyển khoản trước của đơn trả khi nhận hàng, 0 là không cọc
  depositVnd: number;
  paidVnd: number;
  // Còn phải chuyển trước khi shop làm tiếp, và hạn chuyển (quá hạn hệ thống huỷ đơn)
  amountDue: number;
  paymentDueAt: string | null;
  refundVnd: number;
  refundedAt: string | null;
  cancelReason: string | null;
  cancelledBy: "CUSTOMER" | "STAFF" | "SYSTEM" | null;
  carrier: string | null;
  trackingCode: string | null;
  // Khách tự huỷ được (shop chưa xác nhận); đơn có hàng làm riêng (chính sách huỷ khác)
  canCancel: boolean;
  madeToOrder: boolean;
  timeline: { status: import("./order").OrderStatus | null; at: string }[];
  items: { productName: string; unitPriceVnd: number; quantity: number }[];
  // Còn phải chuyển khoản: amountVnd là phần còn lại của cả đơn hoặc tiền cọc (deposit)
  payment: { bankName: string; accountNumber: string; accountName: string; transferNote: string; amountVnd: number; deposit: boolean } | null;
};

type Options = { fresh?: boolean };

// Chỉ trả null khi BE nói 404. Lỗi khác ném tiếp để trang trả 500, không thành soft 404
async function get<T>(path: string, { fresh }: Options = {}): Promise<T | null> {
  const res = await fetch(`${API_URL}/api/v1${path}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    ...(fresh ? { cache: "no-store" } : { next: { revalidate: REVALIDATE_SECONDS, tags: [API_CACHE_TAG] } }),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`API ${path} responded ${res.status}`);
  return res.json();
}

async function must<T>(path: string): Promise<T> {
  const body = await get<T>(path);
  if (!body) throw new Error(`API ${path} responded 404`);
  return body;
}

function query(params: Record<string, string | number | boolean | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value !== undefined) search.set(key, String(value));
  return search.toString();
}

export const PRODUCTS_PER_PAGE = 12;
export const POSTS_PER_PAGE = 9;

export function getProducts(params: { page?: number; limit?: number; category?: string; featured?: boolean; exclude?: string } = {}) {
  return must<Paged<Product>>(`/products?${query({ limit: PRODUCTS_PER_PAGE, ...params })}`);
}

export async function getProduct(slug: string) {
  const body = await get<{ data: Product & { posts: Pick<PostSummary, "title" | "slug" | "excerpt" | "publishedAt">[] } }>(
    `/products/${encodeURIComponent(slug)}`,
  );
  return body?.data ?? null;
}

export async function getCategories() {
  return (await must<{ data: Category[] }>("/categories")).data;
}

export async function getCategory(slug: string) {
  return (await get<{ data: Category }>(`/categories/${encodeURIComponent(slug)}`))?.data ?? null;
}

export function getPosts(params: { page?: number; limit?: number; category?: string; featured?: boolean; exclude?: string } = {}) {
  return must<Paged<PostSummary>>(`/posts?${query({ limit: POSTS_PER_PAGE, ...params })}`);
}

export async function getPost(slug: string) {
  return (await get<{ data: Post }>(`/posts/${encodeURIComponent(slug)}`))?.data ?? null;
}

// Trang tự soạn ở CMS. Danh sách chỉ có trang đã đăng
export type ContentPageLink = { title: string; slug: string; showInFooter: boolean; noindex: boolean; updatedAt: string };
export type ContentPage = {
  title: string;
  slug: string;
  summary: string | null;
  content: string;
  // TEXT: văn bản thuần (lib/content.ts). HTML: đã lọc thẻ ở API, render bằng HtmlBody
  format: "TEXT" | "HTML";
  // "#chat" là mở khung chat với shop
  ctaLabel: string | null;
  ctaHref: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  noindex: boolean;
  ogTitle: string | null;
  ogDescription: string | null;
  ogImageUrl: string | null;
  updatedAt: string;
};

export async function getContentPages() {
  return (await must<{ data: ContentPageLink[] }>("/pages")).data;
}

export async function getContentPage(slug: string) {
  return (await get<{ data: ContentPage }>(`/pages/${encodeURIComponent(slug)}`))?.data ?? null;
}

export async function getPostCategories() {
  return (await must<{ data: PostCategory[] }>("/post-categories")).data;
}

export async function getPostCategory(slug: string) {
  return (await get<{ data: PostCategory }>(`/post-categories/${encodeURIComponent(slug)}`))?.data ?? null;
}

export async function getStore() {
  return (await must<{ data: Store }>("/settings/store")).data;
}

// Bảng redirect khi đổi slug. API lỗi thì coi như trống: trang vẫn trả 404 thay vì 500
export async function getRedirects(): Promise<Record<string, string>> {
  return get<{ data: Record<string, string> }>("/settings/redirects").then((body) => body?.data ?? {}, () => ({}));
}

export type SeoPage = {
  title: string;
  description: string;
  absoluteTitle: boolean;
  noindex: boolean;
  ogTitle: string | null;
  ogDescription: string | null;
  ogImageUrl: string | null;
};

// SEO trang chủ, trang danh sách, trang tĩnh. Sửa ở CMS > Cài đặt SEO
export async function getSeoPages() {
  return (await must<{ data: Record<string, SeoPage> }>("/settings/seo-pages")).data;
}

export type HomeImage = { id: string; version: number; width: number; height: number; alt: string };
export type HomeLink = { label: string; href: string };
export type HomeBanner = { eyebrow: string; title: string; text: string; image: HomeImage | null; primary: HomeLink; secondary: HomeLink | null };
export type HomeSlide = { eyebrow: string; title: string; text: string; image: HomeImage | null; cta: HomeLink | null };
export type Home = { banner: HomeBanner; slides: HomeSlide[] };

// Banner và slide trang chủ, cấu hình ở CMS
export async function getHome() {
  return (await must<{ data: Home }>("/settings/home")).data;
}

export async function getOrder(code: string) {
  return (await get<{ data: OrderSummary }>(`/orders/${encodeURIComponent(code)}`, { fresh: true }))?.data ?? null;
}

export type Account = {
  name: string;
  // null: tài khoản tạo qua Google, chưa có số điện thoại
  phone: string | null;
  email: string | null;
  address: string | null;
  marketingConsent: boolean;
  // false: tài khoản tạo qua Google, chưa đặt mật khẩu
  hasPassword: boolean;
  // Đã liên kết đăng nhập Google
  google: boolean;
  orders: (Pick<OrderSummary, "code" | "createdAt" | "status" | "paymentMethod" | "paymentStatus" | "totalVnd"> & {
    items: { productName: string; quantity: number }[];
  })[];
};

// Trả null khi chưa đăng nhập hoặc phiên hết hạn
export async function getAccount(token: string | null) {
  if (!token) return null;
  const res = await fetch(`${API_URL}/api/v1/account/me`, {
    headers: { authorization: `Bearer ${token}` },
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (res.status === 401) return null;
  if (!res.ok) throw new Error(`API /account/me responded ${res.status}`);
  return ((await res.json()) as { data: Account }).data;
}

// Client id OAuth của Google do API giữ (một chỗ cấu hình). null: shop chưa bật đăng nhập Google, ẩn nút.
// API lỗi cũng coi như chưa bật để trang đăng nhập bằng số điện thoại vẫn dùng được
export async function getGoogleClientId() {
  try {
    return (await get<{ data: { clientId: string } }>("/account/google"))?.data.clientId ?? null;
  } catch {
    return null;
  }
}

// Route handler của web chuyển tiếp request của trình duyệt tới API, kèm token khách nếu có
// clientIp: IP thật của khách (nginx đặt X-Real-IP), để API giới hạn số lần thử theo từng người chứ không theo máy chủ web
export async function forward(path: string, { method = "POST", body, token, clientIp }: { method?: string; body?: unknown; token?: string | null; clientIp?: string | null } = {}) {
  const res = await fetch(`${API_URL}/api/v1${path}`, {
    method,
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(clientIp ? { "x-real-ip": clientIp } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  return new Response(res.body, { status: res.status, headers: { "content-type": "application/json" } });
}

export type Bead = {
  id: string;
  name: string;
  slug: string;
  kind: "BEAD" | "CHARM";
  material: string;
  sizeMm: number;
  priceVnd: number;
  stock: number;
  color: string;
  finish: string;
  note: string | null;
  // Các ảnh vân chất liệu tải ở CMS, ảnh cũ nhất trước. Nhiều ảnh thì hạt trên vòng đan xen ngẫu nhiên; rỗng thì hạt dùng màu trơn
  textures: { id: string; version: number; roughness: number; brightness: number }[];
};


export type BraceletRules = {
  wristCm: { min: number; max: number };
  maxLengthMm: number;
  minBeads: number;
  maxBeads: number;
  // Chuỗi 108 hạt quấn nhiều vòng quanh cổ tay. accentBeads: hạt chủ và hạt tua tính thêm theo cỡ, cùng loại trầm với hạt chính.
  // recommendedSizeMm: cỡ hạt khuyên dùng cho chuỗi, chọn chuỗi thì tự đổi sang cỡ này
  mala: {
    beads: number;
    wraps: number[];
    maxCharms: number;
    maxLengthMm: number;
    recommendedSizeMm: number;
    accentBeads: { name: string; sizeMm: number; count: number }[];
  };
  feeVnd: number;
  leadTime: string;
  cords: { id: string; name: string }[];
  fits: { id: string; name: string; easeCm: number }[];
};

export async function getBracelet() {
  const { rules, beads } = (await must<{ data: { rules: BraceletRules; beads: Bead[] } }>("/bracelet")).data;
  // Bản API cũ (cache còn giữ ngay sau khi cập nhật) chưa có textures: coi như chưa có ảnh vân thay vì làm hỏng trang
  return { rules, beads: beads.map((bead) => ({ ...bead, textures: bead.textures ?? [] })) };
}
