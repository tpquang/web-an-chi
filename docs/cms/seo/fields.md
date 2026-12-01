# Trường SEO trong CMS

Quy cách đầy đủ ở `anchi-seo/references/cms-seo.md`. CMS đặt `noindex`.

| Trường | Sản phẩm | Danh mục | Bài viết | Chủ đề |
|---|---|---|---|---|
| `slug`, tự sinh từ tên | Có | Có | Có | Có |
| `metaTitle` (đếm 45 ký tự, web tự thêm hậu tố) | Có | Có | Có | Có |
| `metaDescription` (đếm 158 ký tự) | Có | Có | Có | Có |
| `alt` của ảnh | Có | | | |
| `noindex`, `canonicalUrl`, `ogImage`, `focusKeyword` | Chưa | Chưa | Chưa | Chưa |
| Cấu hình toàn site, bảng redirect | Chưa | | | |

Sản phẩm thiếu ảnh hoặc mô tả tự `noindex` trên web, không cần trường riêng.

## Trích dẫn trong bài viết

Đoạn có mọi dòng bắt đầu bằng `> ` là trích dẫn (nút "Trích dẫn" trên thanh công cụ), web hiện bằng chữ viết tay Dancing Script, căn giữa. Dùng cho một câu ngắn đáng nhớ, không dùng cho cả đoạn dài.

## Liên kết trong bài viết

Trong đoạn văn hoặc danh sách của bài viết, dùng cú pháp `[nhãn liên kết](/bai-viet/slug)` hoặc `[tên nguồn](https://ten-mien/duong-dan)`. Website hiển thị thành liên kết. Chọn URL nội bộ đã đăng hoặc dùng khối bài cùng chủ đề để bài hẹn giờ chỉ xuất hiện khi tới ngày.
