// File mẫu cho tải về ở trang tự soạn, theo slug trang. File đặt ở apps/web/public/van-ban/ (bản gốc ở docs/policy/).
// "van-ban" nằm trong RESERVED_PAGE_SLUGS ở API để không trang nào chiếm đường dẫn này.
// Đổi slug trang ở CMS thì sửa khoá ở đây; thay file mẫu thì chép đè file cùng tên và sửa sizeKb
export type PageFile = { href: string; label: string; format: string; sizeKb: number };

export const PAGE_FILES: Record<string, PageFile[]> = {
  "quy-dinh-cong-tac-vien": [{ href: "/van-ban/quy-dinh-cong-tac-vien.docx", label: "Quy định cộng tác viên", format: "Word (.docx)", sizeKb: 44 }],
  "hop-dong-cong-tac-vien": [{ href: "/van-ban/hop-dong-cong-tac-vien.docx", label: "Mẫu hợp đồng cộng tác viên", format: "Word (.docx)", sizeKb: 40 }],
  "quyet-dinh-cong-tac-vien": [{ href: "/van-ban/quyet-dinh-cong-tac-vien.docx", label: "Quyết định ban hành", format: "Word (.docx)", sizeKb: 38 }],
};
