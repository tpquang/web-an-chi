// Mọi link nội bộ sinh từ đây để đổi cấu trúc URL chỉ sửa một chỗ
export const productsHref = "/san-pham";
export const postsHref = "/bai-viet";
export const cartHref = "/gio-hang";
// Đặt hàng nằm trong bảng giỏ trượt: link này mở trang giỏ kèm bảng ở bước đặt hàng (xem CHECKOUT_PARAM)
export const checkoutHref = "/gio-hang?dat-hang=1";
export const orderLookupHref = "/tra-cuu-don-hang";
export const aboutHref = "/gioi-thieu";
export const policyHref = "/chinh-sach";
export const privacyHref = "/chinh-sach-bao-mat";
export const loginHref = "/dang-nhap";
export const registerHref = "/dang-ky";
export const accountHref = "/tai-khoan";
// /api/account/google?dong-y=1: khách đã tích ô đồng ý chính sách trước khi sang Google
export const GOOGLE_CONSENT_PARAM = "dong-y";
export const braceletHref = "/thiet-ke-vong-tay";
// Mở trang thiết kế để sửa một vòng đã lưu trong giỏ
export const BRACELET_EDIT_PARAM = "sua";
export const braceletEditHref = (cartSlug: string) => `${braceletHref}?${BRACELET_EDIT_PARAM}=${encodeURIComponent(cartSlug)}`;
// Chỉ nhận đường dẫn nội bộ để ?tiep= không dẫn khách sang trang khác. "/\\x" trình duyệt hiểu như "//x"
export function safeNext(next: string | undefined, fallback: string) {
  return next && /^\/(?![/\\])/.test(next) ? next : fallback;
}

export const productHref = (slug: string) => `/san-pham/${slug}`;
export const categoryHref = (slug: string) => `/danh-muc/${slug}`;
export const postHref = (slug: string) => `/bai-viet/${slug}`;
export const topicHref = (slug: string) => `/chu-de/${slug}`;
// Trang tự soạn ở CMS (bảo hành, đại lý...) nằm ngay dưới gốc
export const contentPageHref = (slug: string) => `/${slug}`;
export const orderHref = (code: string) => `/don-hang/${code}`;
export const productModelHref = (slug: string, updatedAt: string) => `/api/models/${slug}?v=${new Date(updatedAt).getTime()}`;

// Trang 1 không có ?trang để không tạo hai URL cho cùng nội dung
export function pagedHref(base: string, page: number) {
  return page <= 1 ? base : `${base}?trang=${page}`;
}

// Link tới trang của shop trên sàn, mạng xã hội. Trang chủ của sàn ("https://shopee.vn/") hay link tìm kiếm
// không phải gian hàng của shop: trả null để footer không hiện, JSON-LD sameAs không khai
export function shopProfileUrl(url: string | null | undefined) {
  if (!url) return null;
  try {
    const target = new URL(url);
    const isProfile = /^https?:$/.test(target.protocol) && (target.pathname.replace(/\/+$/, "") !== "" || target.search !== "");
    return isProfile && !target.pathname.includes("/search") ? url : null;
  } catch {
    return null;
  }
}

// Link ra sàn hay kênh khác gắn UTM theo anchi-growth mục 4
export function outboundHref(url: string, medium: string, content: string) {
  try {
    const target = new URL(url);
    target.searchParams.set("utm_source", "anchi");
    target.searchParams.set("utm_medium", medium);
    target.searchParams.set("utm_content", content);
    return target.toString();
  } catch {
    return url;
  }
}

// Ảnh banner, slide tải lên từ CMS đi qua tên miền web, link có ?v= nên cache vĩnh viễn
export const homeImageUrl = (image: { id: string; version: number }) => `/api/site-images/${image.id}?v=${image.version}`;
