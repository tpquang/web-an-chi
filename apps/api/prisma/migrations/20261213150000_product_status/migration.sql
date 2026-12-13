-- Trạng thái bán riêng cho sản phẩm: Nháp, Sắp ra mắt, Đang bán, Tạm ngừng (chủ shop chốt 12/2026)
CREATE TYPE "ProductStatus" AS ENUM ('DRAFT', 'COMING_SOON', 'ACTIVE', 'PAUSED');

-- Giữ dữ liệu: đã đăng thành đang bán (bật Sắp ra mắt thì thành sắp ra mắt), lưu trữ thành nháp vì cũng đang ẩn
ALTER TABLE "Product" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Product" ALTER COLUMN "status" TYPE "ProductStatus" USING (
  CASE
    WHEN "status" = 'PUBLISHED' AND "comingSoon" THEN 'COMING_SOON'
    WHEN "status" = 'PUBLISHED' THEN 'ACTIVE'
    ELSE 'DRAFT'
  END
)::"ProductStatus";
ALTER TABLE "Product" ALTER COLUMN "status" SET DEFAULT 'DRAFT';

-- Cờ comingSoon gộp vào trạng thái
ALTER TABLE "Product" DROP COLUMN "comingSoon";
