// Nhãn tiếng Việt trong file Excel, cùng chữ với CMS (apps/cms/src/lib/labels.ts, inventory.ts)
export const productStatusLabel = { DRAFT: "Nháp", COMING_SOON: "Sắp ra mắt", ACTIVE: "Đang bán", PAUSED: "Tạm ngừng" };
export const productTypeLabel = { RETAIL: "Kinh doanh", SUPPLY: "Phát sinh, không bán", CUSTOM: "Vòng xâu hạt" };
export const model3dLabel = { ROUND_BOX: "Hộp tròn", INCENSE_BOX: "Hộp nhang" };
export const publishStatusLabel = { DRAFT: "Bản nháp", PUBLISHED: "Đang hiện", ARCHIVED: "Đã ẩn" };
export const pageFormatLabel = { TEXT: "Văn bản", HTML: "HTML" };
export const materialKindLabel = { GENERAL: "Nguyên liệu khác", BEAD: "Hạt trầm", CHARM: "Charm" };
export const materialGroupLabel = { PACKAGING: "Bao bì", BEAD: "Vòng hạt", CONE: "Nụ", STICK: "Nhang", PRODUCT: "Sản phẩm", CONSUMABLE: "Vật tư tiêu hao" };
export const salesChannelLabel = { WEB: "Web", SHOPEE: "Shopee", TIKTOK: "TikTok", REFERRAL: "Giới thiệu", OTHER: "Khác" };
export const paymentMethodLabel = { COD: "Khi nhận hàng", BANK_TRANSFER: "Chuyển khoản" };
export const paymentStatusLabel = { UNPAID: "Chưa thanh toán", DEPOSITED: "Đã nhận cọc", PAID: "Đã thanh toán", REFUNDED: "Đã hoàn tiền" };
export const orderStatusLabel = {
  PREORDER: "Chờ chuẩn bị",
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  SHIPPING: "Đang giao",
  COMPLETED: "Đã giao",
  CANCELLED: "Đã huỷ",
  RETURNED: "Hoàn hàng",
};
export const batchStatusLabel = { PLANNED: "Đang tính", ORDERED: "Đã đặt hàng", RECEIVED: "Đã nhận hàng" };
export const movementTypeLabel = {
  PURCHASE: "Nhập hàng",
  WRITE_OFF: "Hao hụt",
  PACK_CONSUME: "Dùng đóng gói",
  PACK_PRODUCE: "Đóng thành phẩm",
  ADJUST: "Điều chỉnh",
  SALE: "Bán",
  RETURN: "Trả về kho",
  GIFT: "Tặng",
};
export const conversationStatusLabel = { OPEN: "Cần trả lời", PENDING: "Chờ khách", CLOSED: "Đã xong" };
export const staffRoleLabel = { OWNER: "Chủ shop", SALES: "Nhân viên" };
