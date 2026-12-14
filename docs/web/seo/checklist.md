# Checklist SEO website

Quy tắc ở skill `anchi-seo`. Trước khi ra mắt: đặt `NEXT_PUBLIC_SITE_URL` đúng domain thật và `SITE_INDEXING=on`. Thiếu biến này thì toàn site noindex và `robots.txt` chặn hết, đúng ý cho dev và bản test.

## Đã có

- [x] Render phía server, `lang="vi"`, URL không dấu, link sinh từ `lib/links.ts`
- [x] Title, description cắt theo ranh giới từ, canonical tuyệt đối ở mọi trang công khai
- [x] BE trả 404 thì trang 404; BE lỗi thì trang chưa cache trả 500, trang đã cache vẫn chạy (đã thử tắt API)
- [x] Fetch tới API có timeout 8 giây
- [x] Sitemap gồm trang chủ, danh mục, sản phẩm đủ điều kiện index, bài viết, chủ đề; BE lỗi thì sitemap lỗi, không rút gọn
- [x] Noindex toàn site theo `SITE_INDEXING`
- [x] Sản phẩm chưa có ảnh hoặc mô tả: `noindex, follow` và không vào sitemap. Toàn bộ sản phẩm mẫu đang ở trạng thái này
- [x] Giỏ, đặt hàng, đơn hàng, tra cứu: `noindex`
- [x] `PageBreadcrumb` sinh cả phần hiển thị và `BreadcrumbList` từ một danh sách
- [x] JSON-LD `Organization` (kèm `logo`, `sameAs` từ CMS > Thông tin cửa hàng), `WebSite`, `Product` + `Offer` (kèm `brand`, `sku`, `shippingDetails`, chỉ xuất khi sản phẩm đủ điều kiện index), `Article`, qua `safeJsonLd`
- [x] Header bảo mật trong `next.config.ts`, HSTS khi site chạy https, tắt `X-Powered-By`
- [x] Google Tag Manager theo `NEXT_PUBLIC_GTM_ID` (hoặc GA4 trực tiếp theo `NEXT_PUBLIC_GA_ID`), chỉ nạp khi `SITE_INDEXING=on`; sự kiện `add_to_cart`, `purchase` đẩy vào dataLayer chuẩn GA4
- [x] Đổi slug sản phẩm, danh mục, bài viết, chủ đề trên CMS: API tự ghi redirect (setting `redirects`), URL cũ trả 308 một bước sang URL mới
- [x] `www` chuyển 301 về tên miền gốc trong 1 bước, cả `http://www` (nginx trong `deploy.sh`, sửa khối cổng 80 certbot sinh ra; production sửa tay 14/12/2026); favicon là `app/favicon.ico` (bỏ chuyển 308 sang `/icon.svg` 11/2026 vì file đó không còn, favicon bị 404)
- [x] `llms.txt` liệt kê trang chính, danh mục (bỏ danh mục chưa có hàng, khớp sitemap; ghi mô tả SEO ngắn, chưa có mới dùng mô tả dài), bài viết; chỉ có khi `SITE_INDEXING=on`
- [x] Trước ngày mở bán, chuyển trang sản phẩm về `/countdown` là cờ ở CMS, mặc định tắt. Không bật khi site đã index
- [x] Article có `publisher.logo`, `image` (ảnh bìa hoặc ảnh OG mặc định), `inLanguage`; trang 404 có title riêng
- [x] Phân trang `?trang=N` bằng link thật; `?trang=1` và trang vượt quá trả 404
- [x] `next/image` cho ảnh sản phẩm, chỉ nhận tên miền trong `IMAGE_HOSTNAMES`
- [x] Trang sản phẩm và bài viết dựng ở lần xem đầu rồi cache (ISR)
- [x] Ảnh OG mặc định 1200×630 (`public/brand/default-og.png`), thẻ `twitter:card` = `summary_large_image`
- [x] Logo trong JSON-LD là PNG 512×512 (`public/brand/logo-square.png`), Google không nhận SVG
- [x] Organization có `PostalAddress` (tách thôn, xã, tỉnh), `contactPoint`; có địa chỉ thì thêm loại `Store`. `sameAs` gồm Zalo OA, fanpage, bỏ link trang chủ sàn và link tìm kiếm
- [x] Title không lặp tên site, không thừa khoảng trắng (`pageMeta` tự xử lý title gõ ở CMS)
- [x] Menu, hàng danh mục, hàng chủ đề không link tới danh mục, chủ đề rỗng; link bảo hành ẩn khi trang `bao-hanh` chưa đăng
- [x] File Word ở `/van-ban/` có header `X-Robots-Tag: noindex`
- [x] Ảnh banner trang chủ `loading="eager"` + `fetchPriority="high"` (Next 16 bỏ `priority`); ảnh bìa bài viết tải lên CMS qua `/_next/image`
- [x] Product: `sku` theo id (không đổi khi sửa slug), `deliveryTime` và `hasMerchantReturnPolicy` đọc số ngày từ CMS > Thông tin cửa hàng
- [x] Danh mục chưa có sản phẩm đang bán: `noindex` và không vào sitemap; danh mục có hàng xuất `ItemList`
- [x] Trang `/chinh-sach`: giao hàng, đổi trả, thanh toán, bảo mật; có trong sitemap và footer
- [x] `/countdown` chuyển 308 về trang chủ sau giờ mở bán
- [x] Sự kiện GA4 `view_item`, `add_to_cart`, `begin_checkout`, `purchase`
- [x] Mô hình 3D và khung chat nạp bằng `next/dynamic`

## Còn thiếu

- [ ] Ảnh OG riêng theo bài (ảnh mặc định đã có)
- [ ] Trang 500 trả HTML rỗng chờ JS dựng giao diện lỗi; mã 500 đúng nhưng người dùng tắt JS không thấy chữ
- [ ] Màn hình CMS xem, sửa, xoá redirect thủ công (bảng tự ghi đã có, xem trên)
- [ ] Webhook xoá cache khi lưu trên CMS; hiện web cập nhật sau tối đa 60 giây
- [ ] Đo ngân sách hiệu năng, Lighthouse (mục 10)
- [ ] Trang giới thiệu có người sáng lập, ảnh xưởng, giấy phép kinh doanh (mục 8)
- [ ] Tác giả bài viết dạng `Person`, trang `/tac-gia/<slug>`
