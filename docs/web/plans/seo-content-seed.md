# Kế hoạch SEO cho dữ liệu seed An Chi

## Hiện trạng trước khi cập nhật

- Snapshot `apps/api/prisma/sample-data.json` có 4 sản phẩm, 5 danh mục sản phẩm, 7 bài đã đăng và 3 chủ đề bài viết. Cả 4 sản phẩm và 7 bài đều thiếu `seoTitle` và `seoDescription` riêng. Một số mô tả đã có giọng gần gũi nhưng còn chung chung, đặc biệt là hai hộp nụ cùng quy cách 30 nụ.
- Hộp nụ thường và vòng 108 hạt thiếu ảnh sản phẩm. Hộp nhang đang dùng ảnh có alt “Logo An Chi”. Hộp nụ cao cấp có ảnh trong seed và cần đối chiếu ảnh với hàng đang bán. Cả bốn bản ghi có `noindex: false` trong snapshot. Cần kiểm tra cả robots thực tế vì web còn áp dụng điều kiện đủ ảnh, mô tả và cấu hình toàn site.
- Một số bài cũ coi mùi, vân hoặc lượng khói là dấu hiệu mạnh về thành phần. Hai bài bàn thờ nhắc dùng nhang không tăm ở phòng kín. Bài góc làm việc gợi ý dùng theo lượng khói cảm nhận. Sửa các đoạn này trước khi mở rộng nhóm bài hướng dẫn. EPA khuyến nghị thông gió phù hợp khi đốt nhang trong nhà. [EPA về bụi hạt trong nhà](https://www.epa.gov/indoor-air-quality-iaq/sources-indoor-particulate-matter-pm)
- Seed tìm sản phẩm và bài theo slug rồi cập nhật các trường có trong snapshot. Với bài viết, lần nạp lại còn đặt lại danh sách sản phẩm liên quan. Thay đổi biên tập nên đi qua CMS, sau đó xuất snapshot theo quy trình repo để các lần nạp mới dùng cùng phiên bản.

## Thứ tự triển khai

1. **Đối chiếu dữ liệu.** Lấy đường cơ sở 28 ngày từ Search Console theo URL và truy vấn nếu có quyền truy cập. Chủ shop xác nhận ảnh, quy cách, nhãn thành phần và những nhận xét đã thử trên đúng lô. Mỗi nhận xét về mùi, khói hoặc thời gian cháy cần điều kiện quan sát cụ thể. Ghi rõ chỗ chưa có dữ kiện trong phiếu biên tập.
2. **Sửa 4 trang sản phẩm và 7 bài đang có.** Giữ slug. Điền tóm tắt, nội dung, hướng dẫn, metadata, alt cho ảnh đúng sản phẩm và liên kết liên quan. Kiểm HTML hiển thị, canonical, sitemap và điều kiện index trên bản xem trước. Đối với trang còn thiếu ảnh thật, đối chiếu robots và dùng công tắc SEO khi cần.
3. **Chia 30 bài thành 5 tuyến, mỗi tuyến 6 bài.** Dùng cụm chính từ [nghiên cứu 330 từ khóa](../seo/nghien-cuu-tu-khoa-tram-huong.md), kết nối bài cùng chủ đề và sản phẩm thật trong seed. Dùng ảnh mặc định của website khi thiếu ảnh thật.
4. **Nạp và kiểm snapshot.** Đợt này cập nhật snapshot trực tiếp theo yêu cầu của chủ shop. Các bài dùng chức năng hẹn giờ sẵn có của CMS. Sau khi đưa bộ này lên CMS thật, các chỉnh sửa tiếp theo đi qua CMS rồi xuất lại bằng `npm run db:pull-seed`. Đối chiếu các slug trước khi thay snapshot bằng bản xuất production.

## Bốn trang sản phẩm

| Slug | Cụm tìm kiếm đề xuất | Tóm tắt đề xuất | Việc cần làm trước khi đăng |
|---|---|---|---|
| `nu-tram-huong` | nụ trầm hương hộp 30 nụ | Hộp tròn 30 nụ, mỗi nụ cao khoảng 38 mm. Bạn có thể xem cách chuẩn bị đế và châm nụ trước lần dùng đầu tiên. | Chụp hộp, nụ và ảnh cạnh thước. Mô tả một lần thử trong không gian thông thoáng. Bỏ câu gợi ý đốt mỗi tối. |
| `nu-tram-huong-cao-cap` | nụ trầm hương cao cấp 30 nụ | Hộp tròn 30 nụ thuộc dòng cao cấp của An Chi. Xem quy cách và hướng dẫn để chọn cho mình hoặc chuẩn bị một món quà nhỏ. | Làm rõ khác biệt có thể kiểm tra giữa hai hộp. Xác nhận ảnh và căn cứ cho giá gạch ngang hiện có. |
| `nhang-tram-huong-cao-cap` | nhang trầm hương hộp 100 nén | Hộp giấy 100 nén cho góc thờ gia đình. Khi chọn, bạn có thể đối chiếu quy cách nén với lư đang dùng. | Xác nhận loại tăm, chiều dài, thành phần, hồ sơ xuất xứ đang ghi và ảnh hộp mở. |
| `vong-tay-tram-huong-108-hat` | vòng tay trầm hương 108 hạt 6 mm | Chuỗi xâu sẵn gồm 108 hạt cỡ 6 mm. Nếu định quấn nhiều vòng, hãy đo cổ tay và hỏi shop về độ vừa trước khi đặt. | Xác nhận tên loại hạt bằng hồ sơ, ảnh trên cổ tay thật, chiều dài chuỗi và giá hiển thị theo cấu hình hạt. |

Mô tả chi tiết triển khai theo thứ tự quy cách, tình huống sử dụng, cách chọn và bảo quản. Trường SEO title giữ gọn trong khoảng 65 ký tự tính cả hậu tố. SEO description riêng thường 120–158 ký tự theo quy ước dự án. Nội dung cần trả lời câu hỏi thật của người đọc và tóm tắt đúng trang. [Google Search Central về nội dung hữu ích](https://developers.google.com/search/docs/fundamentals/creating-helpful-content) · [Google Search Central về snippet](https://developers.google.com/search/docs/appearance/snippet)

## Bảy bài đang có

| Slug | Thay đổi ưu tiên |
|---|---|
| `cach-phan-biet-tram-huong-that` | Đặt hồ sơ, mô tả hàng và chính sách đổi trả trước quan sát cảm quan. Giải thích giới hạn của từng dấu hiệu. |
| `tram-tu-nhien-va-tram-cay` | Chuẩn hóa khái niệm và cách gọi sau khi đối chiếu nguồn, làm rõ cách hỏi xuất xứ thuộc lô nào. |
| `cach-dot-nu-tram` | Thay trình tự cầm nụ bằng hướng dẫn theo đế chịu nhiệt và chỉ dẫn của sản phẩm. Thêm bước trông chừng, xử lý phần đang cháy và chờ nguội. |
| `bao-quan-vong-tay-tram-huong` | Tập trung vào lau, cất và kiểm tra dây. Bỏ lời bảo đảm về mùi sau khi cất hộp. |
| `chuan-bi-nhang-tram-ram-thang-gieng` | Bỏ hướng dẫn cho phòng kín. Tính số lượng theo nếp nhà và đối chiếu ngày giao thực tế. |
| `xong-tram-o-goc-lam-viec` | Chuyển trọng tâm sang vị trí đặt lư, khoảng cách với giấy tờ và việc ở lại trông. Bỏ gợi ý về khả năng tập trung. |
| `chon-nhang-tram-cho-ban-tho` | Ưu tiên độ vừa của lư, nhãn thành phần và cách dùng. Bỏ kết luận về hương liệu dựa vào mùi. |

## Tuyến nội dung và lịch đăng

Đợt đầu sửa 11 trang hiện có. Kế hoạch ban đầu đăng dần từ 07/12/2026; ngày 01/12/2026 chủ shop cho bật toàn bộ 30 bài ngay (seed đổi ngày đăng về trước 01/12, giữ thứ tự bảng dưới). Lịch gốc: Mỗi tuần có một bài của mỗi tuyến. ID trỏ tới [bản thảo đầy đủ](../seo/30-bai-viet-tram-huong.md). Các bài thuộc tuyến mới tự liên kết qua trang chủ đề và khối bài cùng chủ đề khi bài đến lịch.

| Tuần bắt đầu | Thứ Hai · Dùng trầm ở nhà | Thứ Ba · Nụ và lư xông | Thứ Tư · Nhang và nguồn gốc | Thứ Năm · Vòng tay | Thứ Sáu · Quà và nếp nhà |
|---|---|---|---|---|---|
| 07/12/2026 | 01 | 04 | 07 | 16 | 25 |
| 14/12/2026 | 02 | 05 | 08 | 17 | 29 |
| 21/12/2026 | 03 | 10 | 22 | 18 | 26 |
| 28/12/2026 | 13 | 11 | 23 | 19 | 27 |
| 04/01/2027 | 15 | 06 | 09 | 20 | 30 |
| 11/01/2027 | 14 | 12 | 24 | 21 | 28 |

Bài 29 về quà Tết lên ở tuần 2 để có thời gian tích lũy hiển thị. Tư liệu ưu tiên theo thứ tự tuyến là video cách đặt đế ở nhà, ảnh đáy nụ và lư, ảnh nhãn thật, ảnh đo cổ tay và ảnh món quà được gói. Chuyển thể sang Reels, TikTok, carousel hoặc Threads. Link mạng xã hội dùng UTM theo kênh và bài, link trong website dùng URL chuẩn. Ưu tiên ba bài trụ cột 01, 07 và 16 cho đường dẫn từ trang danh mục phù hợp.

Đo ở mốc 14, 28 và 56 ngày kể từ từng đợt. Theo dõi URL hợp lệ trong sitemap, lượt hiển thị và click theo truy vấn, CTR và đường đi từ bài sang sản phẩm, giỏ và đơn hàng ở nơi đã có dữ liệu đo. Khi hai trang cạnh tranh cùng truy vấn, kiểm lại ý định tìm kiếm trước khi đổi title hoặc gộp bài. Rà lại liên kết đích khi có ảnh mới, đổi slug hoặc thay sản phẩm.

## Hiện trạng sau cập nhật

Bốn bài về phân biệt trầm, trầm tự nhiên và trầm cấy, hỏi người bán và đọc xuất xứ kể theo các tình huống của nhân vật minh họa Mai. Mỗi bài giữ một câu hỏi chính, có ví dụ áp dụng và liên kết đến bài đã lên lịch trước nó hoặc đã công khai khi đợt biên tập được đưa lên.

Snapshot có 37 bài và 8 chủ đề. Bài chưa có ảnh bìa dùng thumbnail và ảnh chia sẻ mặc định của An Chi. Sản phẩm thiếu ảnh thật dùng thumbnail mặc định và được web tự đặt noindex cho tới khi có ảnh và mô tả. Sản phẩm chỉ hiển thị bài liên quan sau giờ đăng. Chủ đề chưa có bài đến lịch được đặt noindex và nằm ngoài sitemap.
