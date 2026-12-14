import { getContentPages, type Store } from "./api";
import { contentPageHref } from "./links";

// Điều khoản dùng chung cho trang Giới thiệu, Chính sách mua hàng và trang sản phẩm, để các trang nói cùng một con số.
// Phí giao, thời gian giao, câu đổi trả, phần trăm cọc sửa ở CMS > Thông tin cửa hàng; phần dưới đây chủ shop chốt 12/2026

// Thời gian hoàn thiện vòng trầm tốc tự thiết kế, mix charm, tuỳ mẫu và độ chi tiết
export const CUSTOM_LEAD_TIME = "7–14 ngày";

// Trang tự soạn Chính sách bảo hành (CMS > Trang, slug bao-hanh). Trang còn nháp hoặc chưa tạo thì null:
// trang gọi không đặt link, vì link tới trang 404 làm hỏng trải nghiệm và bị Google tính là link gãy
const WARRANTY_SLUG = "bao-hanh";

export async function getWarrantyHref() {
  const pages = await getContentPages().catch(() => []);
  return pages.some((page) => page.slug === WARRANTY_SLUG) ? contentPageHref(WARRANTY_SLUG) : null;
}

// Phần trăm cọc của vòng tự thiết kế. null khi shop chưa bật cọc cho vòng tự thiết kế
// hoặc chưa có tài khoản nhận chuyển khoản: khi đó không nhắc tới cọc
export function customDepositPercent(store: Store) {
  const deposit = store.deposit;
  return deposit?.enabled && deposit.forCustom && store.bank ? deposit.percent : null;
}
