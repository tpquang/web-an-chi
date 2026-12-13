import type { ProductStatus } from "./api";

// Nhãn thay nút thêm vào giỏ của sản phẩm đang hiện nhưng chưa nhận đặt. Đang bán thì null.
// Trạng thái sửa ở CMS > Sản phẩm; nháp không bao giờ tới web
const NOT_ORDERABLE: Partial<Record<ProductStatus, string>> = {
  COMING_SOON: "Sắp ra mắt",
  PAUSED: "Tạm ngừng",
};

export function notOrderableLabel(status: ProductStatus) {
  return NOT_ORDERABLE[status] ?? null;
}
