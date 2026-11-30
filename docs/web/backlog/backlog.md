# Backlog website

## Cần chủ dự án quyết định

- [ ] Tên miền chính thức
- [ ] Duyệt logo vector trong `design/logo`, nhất là dòng "TRẦM HƯƠNG" dựng lại bằng Be Vietnam Pro
- [x] Danh mục, ảnh và thông tin sản phẩm thật thay `sample-data.json`: file seed giờ chép từ production (`npm run db:pull-seed`, 11/2026)
- [ ] Link gian hàng Shopee, TikTok Shop thật. Dữ liệu mẫu đang trỏ tới trang tìm kiếm của sàn
- [ ] Tài khoản ngân hàng nhận chuyển khoản, cổng thanh toán online, đơn vị vận chuyển, phí giao theo vùng
- [ ] Nội dung chính sách đổi trả, giao hàng, bảo mật
- [ ] Câu chuyện và nguồn hàng thật cho trang `/gioi-thieu` (hiện chỉ nêu nguyên tắc)
- [ ] Xác minh số điện thoại bằng OTP khi tạo tài khoản; hiện dùng mã đơn cũ để xác nhận chủ số
- [ ] Nơi hosting và nơi lưu ảnh
- [ ] Phí hộp quà, giấy bọc quà cho vòng tự thiết kế: hiện chưa tính, chỉ ghi "shop báo phí khi gọi xác nhận"
- [ ] Chuỗi 108 hạt có bắt buộc hạt chủ và tua không (hiện mặc định có, khách bỏ tick được)
- [ ] Vòng đơn có cần dài hơn 30 cm không (giới hạn 200 hạt chỉ chạm được với chuỗi)
- [ ] Sản phẩm hộp tròn: nhãn in ghi 30 nụ, dữ liệu sản phẩm vẫn ghi 25 nụ
- [x] Trang sản phẩm thường: thêm vào giỏ mở bảng giỏ hàng như vòng tự thiết kế (11/2026)

## P0

Kế hoạch đang làm: [2026-11-hoan-thien-goal.md](../plans/2026-11-hoan-thien-goal.md).

- [x] Thông báo đơn mới cho shop qua Telegram (11/2026). Điền `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` ở server
- [x] Rate limit cho `POST /orders`, `orders/lookup`, huỷ đơn
- [x] Trang chính sách và giới thiệu, link ở footer. Nội dung thật vẫn cần chủ shop viết
- [x] Đổi mật khẩu tài khoản khách
- [x] Trang bảo hành, chính sách đại lý, cộng tác viên (soạn ở CMS)
- [x] Đăng nhập Google (cần shop tạo OAuth client, xem `docs/setup.md`)
- [x] Xem mô hình 3D `.glb` của sản phẩm

## Pháp lý dữ liệu cá nhân (11/2026)

Chính sách `/chinh-sach-bao-mat` và ghi nhận đồng ý đã có. Các việc dưới đây cần chủ shop quyết định hoặc tự làm, nên hỏi luật sư:

- [ ] Xác định shop là hộ kinh doanh, doanh nghiệp siêu nhỏ hay doanh nghiệp nhỏ: quyết định có được miễn hồ sơ đánh giá tác động xử lý dữ liệu (Luật 91/2025 Điều 21, 22) và nhân sự bảo vệ dữ liệu (Điều 33 khoản 2) hay không (Điều 38)
- [ ] Hồ sơ đánh giá tác động chuyển dữ liệu ra nước ngoài (Điều 20) khi dùng Google (đăng nhập, Analytics) hoặc máy chủ đặt ngoài Việt Nam: hộ kinh doanh cũng không được miễn
- [ ] Số tài khoản ngân hàng khi hoàn tiền là dữ liệu nhạy cảm theo NĐ 356/2025: hạn chế hỏi qua chat, xoá sau khi hoàn; nếu lưu lâu dài thì mất miễn trừ
- [ ] Banner cho phép từ chối cookie đo lường trước khi bật Google Analytics, Facebook Pixel
- [ ] Thời hạn lưu cụ thể cho đơn hàng (theo luật kế toán, thuế) và hội thoại chat; có xoá tự động hay không
- [ ] Quy trình nội bộ: ai nhận yêu cầu xem, sửa, xoá dữ liệu; xác nhận trong 2 ngày làm việc; xử lý sự cố lộ dữ liệu và báo A05 trong 72 giờ
- [ ] Thông tin pháp lý của chủ shop trên chính sách (tên hộ kinh doanh hoặc công ty, mã số thuế), cần thêm trường ở CMS > Thông tin cửa hàng

## P1

- [ ] Nối Facebook Page, Zalo OA vào Hộp thư (cần duyệt ứng dụng Meta, OA đã xác minh, tên miền HTTPS)
- [ ] Thông báo tin chat mới cho nhân viên khi không mở CMS (Zalo, email hoặc thông báo trình duyệt)
- [ ] Gửi ảnh trong chat
- [ ] Quên mật khẩu tự phục vụ (cần kênh OTP). Hiện khách nhắn shop, nhân viên đặt lại ở CMS
- [ ] Hiện charm `.glb` trên vòng tự thiết kế (CMS đã tải được, web chưa dùng)
- [x] Ảnh OG mặc định `public/brand/default-og.png` và ảnh theo trang qua `lib/seo.ts`
- [x] Đo phễu: `view_item`, `add_to_cart`, `begin_checkout`, `purchase` (`lib/track.ts`). Cần đặt `NEXT_PUBLIC_GA_ID` ở server
- [ ] Gợi ý dùng kèm trong bảng giỏ hàng sau khi thêm vào giỏ (bậc 3 của `anchi-growth`)
- [ ] CI chạy typecheck, build, kiểm tra màu viết cứng; ESLint, test tự động; Dockerfile

## P2

- [ ] Tìm kiếm sản phẩm
- [ ] Mã giảm giá
- [ ] Log có cấu trúc
