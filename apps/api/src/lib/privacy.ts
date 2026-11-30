// Phiên bản chính sách bảo mật đang áp dụng (ngày hiệu lực). Sửa nội dung chính sách đáng kể thì đổi số này và
// ngày ở apps/web/src/lib/privacy.ts cùng lúc: khách đã đồng ý bản cũ được hỏi lại ở lần đăng nhập hoặc đặt hàng tiếp theo
export const PRIVACY_VERSION = "2026-11-30";

export type ConsentSource = "register" | "login" | "google" | "checkout";

// Dữ liệu ghi vào Customer làm bằng chứng đồng ý (NĐ 356/2025 yêu cầu chứng minh được thời điểm và nội dung đồng ý)
export const privacyConsent = (source: ConsentSource) => ({
  privacyConsentAt: new Date(),
  privacyVersion: PRIVACY_VERSION,
  privacyConsentSource: source,
});

export const hasCurrentConsent = (customer: { privacyVersion: string | null }) => customer.privacyVersion === PRIVACY_VERSION;
