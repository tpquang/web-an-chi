import "server-only";
import { getSeoPages, type SeoPage } from "./api";
import { pageMeta } from "./seo";

// SEO của trang không có slug, sửa ở CMS > Cài đặt SEO. Bản dưới đây là mặc định trong code,
// dùng khi API lỗi để trang vẫn có title. Phải khớp SEO_PAGES trong apps/api/src/lib/seo-pages.ts
// Mặc định không có chữ, ảnh chia sẻ riêng: dùng title, description và ảnh OG mặc định của site
const noOg = { ogTitle: null, ogDescription: null, ogImageUrl: null };

export const PAGE_SEO_DEFAULTS = {
  home: {
    title: "Trầm hương tự nhiên Phúc Trạch, Hương Khê | Trầm Hương An Chi",
    description:
      "Nhang trầm, nụ trầm và vòng tay trầm hương tự nhiên từ vùng Phúc Trạch, Hương Khê, Hà Tĩnh. Ghi rõ thành phần, kích thước, cách dùng. Giao hàng toàn quốc.",
    absoluteTitle: true,
    noindex: false,
    ...noOg,
  },
  products: {
    title: "Sản phẩm trầm hương",
    description:
      "Nụ trầm, nhang trầm và vòng tay trầm hương tại An Chi, cho những buổi tối thư giãn và góc thờ ấm cúng. Mỗi món ghi rõ quy cách, cách dùng và giá.",
    absoluteTitle: false,
    noindex: false,
    ...noOg,
  },
  posts: {
    title: "Bài viết về trầm hương",
    description:
      "Kiến thức trầm hương, cách phân biệt trầm thật, hướng dẫn đốt nhang, xông nụ, bảo quản vòng tay và chuẩn bị trầm cho các dịp lễ trong năm.",
    absoluteTitle: false,
    noindex: false,
    ...noOg,
  },
  bracelet: {
    title: "Tự thiết kế vòng tay trầm hương",
    description:
      "Chọn từng hạt trầm tốc, trầm sánh, trầm chìm nước, charm bạc, vàng và hạt đá, xếp vòng 3D theo cỡ cổ tay, xem giá ngay và đặt hàng tại Trầm Hương An Chi.",
    absoluteTitle: false,
    noindex: false,
    ...noOg,
  },
  about: {
    title: "Về chúng tôi | Trầm Hương An Chi",
    description:
      "Trầm Hương An Chi làm nụ trầm, nhang trầm từ bột trầm Phúc Trạch (Hương Khê, Hà Tĩnh) và keo bời lời, cùng vòng trầm tốc gỗ mộc. Giá vừa tầm, dùng mỗi ngày.",
    absoluteTitle: true,
    noindex: false,
    ...noOg,
  },
  policy: {
    title: "Chính sách mua hàng",
    description:
      "Điều khoản mua hàng tại Trầm Hương An Chi: tài khoản, đặt hàng và xác nhận, giá, thanh toán, giao hàng, đổi trả, huỷ đơn, thông tin shop thu thập và cách khiếu nại.",
    absoluteTitle: false,
    noindex: false,
    ...noOg,
  },
  privacy: {
    title: "Chính sách bảo mật dữ liệu cá nhân",
    description:
      "Trầm Hương An Chi thu thông tin nào khi bạn tạo tài khoản, đặt hàng, nhắn tin; dùng để làm gì, chia sẻ với ai, lưu bao lâu và cách bạn xem, sửa, xoá dữ liệu.",
    absoluteTitle: false,
    noindex: false,
    ...noOg,
  },
} satisfies Record<string, SeoPage>;

export type PageSeoKey = keyof typeof PAGE_SEO_DEFAULTS;

// API lỗi thì dùng mặc định: thiếu cài đặt SEO không đáng làm trang 500
export async function pageSeo(key: PageSeoKey): Promise<SeoPage> {
  const pages = await getSeoPages().catch(() => null);
  return pages?.[key] ?? PAGE_SEO_DEFAULTS[key];
}

// Metadata cho trang tĩnh. page > 1 là trang phân trang của danh sách
export async function staticPageMeta(key: PageSeoKey, path: string, page = 1) {
  const seo = await pageSeo(key);
  return pageMeta({
    title: page > 1 ? `${seo.title}, trang ${page}` : seo.title,
    absoluteTitle: seo.absoluteTitle,
    description: seo.description,
    path,
    noindex: seo.noindex,
    image: seo.ogImageUrl,
    ogTitle: seo.ogTitle,
    ogDescription: seo.ogDescription,
  });
}
