# Khung nội dung theo loại trang

Thứ tự section từ trên xuống. Mọi section SEO render ở server.

## Trang chủ

```
Banner: H1 có từ khoá + câu dẫn + một nút primary, thẻ phí giao và cách đặt hàng (CMS /home)
Sản phẩm nổi bật: tối đa 4 thẻ
Slide giới thiệu trầm hương: 1–6 slide, có slide dẫn sang trang hub cách phân biệt trầm (CMS /home)
Bài viết nổi bật: tối đa 3 bài
Footer
```

Thứ tự khối cố định theo `anchi-ui-ux/references/layout.md`. Danh mục nằm trong menu Sản phẩm ở header. Chữ của mọi slide có trong HTML server nên Google đọc được, slide nên giữ phần cách chọn trầm và lý do tin An Chi. Bằng chứng xã hội chỉ dùng số thật.

## Danh mục

```
Breadcrumb
H1 + mô tả 80–150 chữ
Bộ lọc (không index)
Lưới sản phẩm, phân trang bằng link thật
Hướng dẫn chọn: 200–400 chữ
Danh mục liên quan, bài viết liên quan
```

JSON-LD: BreadcrumbList.

## Sản phẩm

```
Breadcrumb
Ảnh | H1, giá, tình trạng còn hàng, chọn số lượng, nút Thêm vào giỏ (primary duy nhất)
Thông số: chất liệu, xuất xứ, kích thước, trọng lượng
Mô tả riêng: 150–300 chữ
Cách dùng và bảo quản
Giao hàng, đổi trả
Sản phẩm dùng kèm: tối đa 4
Bài viết liên quan
Câu hỏi thường gặp nếu có câu hỏi thật
```

JSON-LD: BreadcrumbList, Product kèm Offer.

## Bài viết

```
Breadcrumb
H1 + tóm tắt + tác giả, ngày cập nhật
Nội dung H2/H3 (điện thoại: mục lục "Trong bài này" ngay trên nội dung)
Tóm tắt nhanh
Cột phải (máy tính; điện thoại xếp ngay dưới bài): "Có trong bài", thẻ ngang sản phẩm gắn bài có nút Thêm vào giỏ; dưới là mục lục "Trong bài này" (từ 2 tiêu đề ##/###, dính khi cuộn, bấm thì cuộn êm tới mục, mục đang đọc có gạch dọc nhẹ). Không có danh sách chủ đề. Trang tự soạn (quy định, hợp đồng) dùng cùng mục lục, cột phải thêm "Tải file mẫu" khi slug có trong `apps/web/src/lib/page-files.ts`
Bài viết liên quan: 3, cùng chủ đề trước, thiếu thì bù bài mới nhất
```

Chủ shop chốt bố cục này 12/2026 (components/post-menu.tsx, post-products.tsx).

JSON-LD: BreadcrumbList, Article.

## Giỏ hàng, đặt hàng, tra cứu đơn

`noindex`. Không banner, không gợi ý chen vào form. Sau khi đặt: mã đơn, việc xảy ra tiếp theo, cách liên hệ.

## Trang tin cậy

Giới thiệu: chúng tôi là ai · nguồn hàng · nguyên tắc · số liệu thật · liên hệ khớp Organization JSON-LD.

Chính sách: giao hàng, đổi trả, thanh toán, bảo mật. Câu chữ rõ, có ngày cập nhật, link ở footer.

## Trang nội dung tự soạn

Bảo hành, chính sách đại lý, cộng tác viên và các trang tĩnh khác soạn ở CMS (model `Page`), hiện tại đường dẫn gốc `/<slug>`.

- Khung chung: H1 · một đoạn tóm tắt ai được áp dụng · các mục H2 · ngày cập nhật · liên hệ hoặc nút đăng ký (đại lý, CTV).
- Bảo hành: phạm vi, thời hạn, trường hợp không bảo hành, cách gửi yêu cầu. Không hứa điều shop không làm được.
- Đại lý, CTV: điều kiện, mức chiết khấu hoặc hoa hồng (nếu công khai), cách đặt hàng, thanh toán, đối soát, nút liên hệ. Có số liệu thì ghi số, không viết chung chung.
- Mặc định index, có trong sitemap khi đã đăng. Trang chỉ dành cho người đã ký hợp đồng thì bật `noindex`.
- Slug không được trùng route tĩnh của web: API giữ danh sách slug cấm (`RESERVED_PAGE_SLUGS` trong `apps/api/src/modules/admin/admin.pages.ts`). Thêm thư mục route mới dưới `apps/web/src/app` hoặc thư mục mới trong `apps/web/public` thì thêm tên đó vào danh sách.

## Bản đồ liên quan

Mỗi trang tối đa 4 khối liên quan theo thứ tự: sản phẩm cùng danh mục, sản phẩm dùng kèm, bài cùng chủ đề, danh mục liên quan. Dùng `<a href>` render server. Nên gắn bằng tag trên CMS để biên tập tự cập nhật.
