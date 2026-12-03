---
name: anchi-growth
description: Quy tắc tăng trưởng và bán hàng An Chi gồm vị trí CTA, giá và khuyến mãi, quảng cáo, bán kèm, UTM, dữ liệu cá nhân, giữ chân và đo phễu. Dùng khi thêm nút mời mua, popup, banner, mã giảm giá, sản phẩm gợi ý, chạy quảng cáo, gửi Zalo hay email, gắn pixel, hoặc khi người dùng muốn tăng chuyển đổi, doanh thu, giữ chân.
---

# An Chi Growth

Khách mua trầm hương sợ nhất là mua phải hàng giả. Lời mời nào làm khách thấy bị dọa hoặc bị dẫn dắt thì mất nhiều hơn được, nên các luật dưới đây ưu tiên hơn mọi đề xuất bán hàng.

## 1. Luật nền

1. **Thông tin trước, mời sau.** Giá, xuất xứ, phí giao hàng và chính sách đổi trả phải thấy được trước khi khách đặt hàng.
2. **Một màn hình, một nút primary.** Lời mời phụ dùng nút viền hoặc link chữ.
3. **Tối đa 3 điểm chuyển hướng** trên một khung nhìn, tính cả CTA, banner, gợi ý.
4. **Khu đặt hàng sạch.** Trong giỏ và trang thanh toán không có banner, popup, hay link dẫn đi nơi khác.
5. **Bán theo dịp, không bán theo nỗi sợ.** Được viết "Chuẩn bị nhang trầm cho rằm tháng Giêng". Không được viết "Năm nay phạm hạn, nên đốt trầm".
6. **Không hứa công dụng** như "kích tài lộc", "giải hạn", "chữa mất ngủ". Mô tả chất liệu, xuất xứ, cách dùng, ý nghĩa văn hoá.
7. **Không dùng dữ liệu cá nhân để tiếp thị** khi chưa có đồng ý riêng.

## 2. Bậc thang lời mời

| Bậc | Khi nào | Dạng |
|---|---|---|
| 1 | Đang xem danh mục | Thẻ sản phẩm, có nút tròn "+" thêm 1 món vào giỏ ngay trên thẻ (yêu cầu chủ shop 11/2026, `components/card-add-button.tsx`), bấm phần còn lại của thẻ mở trang sản phẩm |
| 2 | Đang xem sản phẩm | "Thêm vào giỏ" là nút primary, gần giá |
| 3 | Vừa thêm vào giỏ | Mở bảng giỏ hàng bên phải (cả sản phẩm thường và vòng tự thiết kế, 11/2026), nút "Thanh toán" ở đáy bảng. Gợi ý dùng kèm tối đa 3 món, nếu có, đặt trong bảng dưới dòng hàng. |
| 4 | Đã mua | Hướng dẫn dùng và bảo quản, không mời mua ngay |

- Luôn ghi giá thật bằng VND. Phí giao hàng hiện trước bước cuối.
- Không popup giảm giá khi khách vừa vào trang.
- Mã giảm giá có điều kiện rõ ràng, hạn dùng thật.

## 3. Theo nhóm khách

Hai nhóm chính mô tả ở [anchi-brand mục 6](../anchi-brand/SKILL.md). Đường đi mong muốn: khách nhóm 1 vào bằng món nhỏ rồi mua lặp lại; khách nhóm 2 vào bằng nhang, bột xông rồi lên vòng tay.

| | Nhóm 1 (22–30) | Nhóm 2 (31–45) |
|---|---|---|
| Món vào cửa | Bộ khởi đầu, hộp nhỏ dưới 350.000đ | Nhang thờ, bột trầm xông nhà |
| Bán kèm | Nụ hoặc nhang đi với lư gốm mini | Nhang đi với bột xông; vòng tay sau đơn nhang đầu tiên, không đặt cạnh nút mua nhang |
| Dịp nhắc | Hết hàng sau 1–2 tháng, theo hướng dẫn dùng đã gửi | Rằm, mùng một, Tết, Vu Lan, nhà mới |
| Kênh | Sàn và mạng xã hội; website giữ vai trò hướng dẫn và chứng minh nguồn gốc | Website, Zalo, Facebook; ưu tiên trang sản phẩm đủ xuất xứ, thành phần |
| Nội dung | Video, ảnh thật cách đốt, lượng khói, thời gian cháy | Cách đọc thành phần, phân biệt hàng thật, giấy tờ nguồn gốc |

- Trang chủ và mục nổi bật xếp món vào cửa của nhóm 1 và món chủ lực của nhóm 2 trước. Danh mục xếp: nụ, nhang, lư và phụ kiện, vòng tay. Shop không bán trầm miếng (bỏ danh mục 12/2026).
- Không làm landing, banner hay quảng cáo cho nhóm 3 trên web khi chưa có hàng và giấy tờ xác minh.
- Các con số mức chi, tần suất mua lại là giả định. Đo bằng phễu ở mục 8 rồi sửa bảng này theo số thật.

## 4. Quảng cáo

An Chi là site bán hàng, nên **không đặt quảng cáo bên thứ ba** như AdSense trên bất kỳ trang nào, vì chúng có thể dẫn khách sang đối thủ.

| Trang | Banner khuyến mãi của chính shop |
|---|---|
| Trang chủ, danh mục | Được, tối đa một dải, có giữ chỗ cố định |
| Bài viết | Một khối cuối bài, liên quan đến chủ đề |
| Sản phẩm | Chỉ dòng chữ ngắn gần giá |
| Giỏ, thanh toán, tài khoản, chính sách | Không |

**Không bao giờ:** popup toàn màn hình, đồng hồ đếm ngược giả, thông báo "có người vừa mua" giả, dải dính đáy che nút mua.

**Quảng cáo trả phí ra ngoài:** nội dung cũng phải theo luật nền, và phải được rà soát theo quy định quảng cáo hiện hành trước khi chạy. Landing dùng đúng URL có UTM, không tạo trang rác.

**Kỹ thuật:** khối banner tự giữ chỗ để không gây CLS; pixel và script `lazyOnload`, không nạp ở môi trường test.

## 5. Bán kèm

- Gợi ý theo cách dùng thật: nhang đi với lư xông, nụ đi với thác khói. Chỉ gợi ý món còn hàng.
- Dạng mặc định là link chữ cuối khối hoặc thẻ nhỏ, không tự thêm vào giỏ, không chọn sẵn.
- Không chen gợi ý vào giữa form thanh toán.
- Link ra tên miền khác mở tab mới, gắn `utm_source=anchi&utm_medium=<trang>&utm_content=<chi tiết>`.
- Link sang Shopee, TikTok Shop là lời mời phụ: nút viền dưới khối mua của trang sản phẩm và ở footer, không bao giờ là nút primary. Không đặt trong giỏ, thanh toán, trang đơn hàng.
- Mỗi nội dung một bản gốc, không sao chép giữa website và các sàn hay kênh khác.

## 6. Dữ liệu cá nhân

- Chỉ thu thứ cần để giao hàng: tên, điện thoại, địa chỉ. Email và ghi chú là tuỳ chọn.
- Chính sách bảo mật ở `/chinh-sach-bao-mat`, theo Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 (hiệu lực 01/01/2026) và Nghị định 356/2025/NĐ-CP. Nội dung phải khớp việc hệ thống làm thật: thêm ô nhập, cookie, dịch vụ bên ngoài (pixel, Zalo, sàn), nơi lưu mới thì sửa bảng `COLLECTED_DATA` ở `apps/web/src/lib/privacy.ts` trong cùng commit; đổi mục đích hoặc loại dữ liệu thì đổi `PRIVACY_VERSION` ở cả web và API để khách được hỏi lại.
- Đồng ý phải là hành động rõ ràng của khách: ô không tích sẵn, hoặc bấm nút Google có câu thông báo ngay cạnh. Im lặng, ô tích sẵn không phải là đồng ý. Đồng ý chính sách không bao gồm đồng ý nhận quảng cáo (`marketingConsent` riêng).
- Trước khi gắn Facebook Pixel, TikTok Pixel, quảng cáo theo hành vi hay chuyển dữ liệu cho bên thứ ba mới: hỏi chủ shop, vì Luật 91/2025 Điều 28 cần đồng ý riêng và Điều 20 có thể cần hồ sơ chuyển dữ liệu ra nước ngoài.
- Không truyền tên, điện thoại, địa chỉ qua URL hay vào công cụ phân tích.
- Nhắc qua email, Zalo chỉ gửi người đã đồng ý riêng, tối đa 2 tin mỗi tháng, theo dịp có thật, có cách huỷ.
- Không chọn sẵn ô đồng ý nhận tiếp thị. Từ 11/2026 trang thanh toán không có ô này (cho gọn); muốn nhắc theo dịp thì xin đồng ý ở chỗ khác, như trang đơn hàng sau khi đặt hoặc tài khoản, không đặt lại vào form thanh toán.

## 6a. Mở bán và đặt chờ (11/2026)

Giờ mở bán, nhận đặt chờ, chuyển trang sản phẩm về đếm ngược đều sửa ở CMS > Thông tin cửa hàng, web đổi sau khoảng một phút, không cần deploy.

- Đồng hồ đếm ngược chỉ chạy tới ngày mở bán thật. Không đặt lại ngày để tạo cảm giác gấp, theo mục 4.
- Đặt chờ đi qua giỏ hàng và trang thanh toán như đơn thường, không có nút hay form riêng. Ghi chú "Đơn đặt chờ" nói rõ ngày giao và việc shop gọi xác nhận. Không hứa giữ hàng hay ưu đãi khi chưa có thật.
- Đơn vào CMS với trạng thái "Chờ chuẩn bị", chưa trừ kho, không tính vào báo cáo lợi nhuận. Chuyển sang trạng thái khác thì mới trừ kho.
- Tắt đặt chờ thì trước ngày mở bán không thêm vào giỏ được, web chỉ còn đồng hồ đếm ngược.
- "Chuyển trang sản phẩm về đếm ngược" chỉ bật khi site chưa có trên Google, theo `anchi-seo`.
- Đo bằng phễu thường (`add_to_cart`, `begin_checkout`, `purchase`), không có sự kiện riêng.

## 6b. Đặt cọc (11/2026)

Bật tắt ở CMS > Thông tin cửa hàng, mục Đặt cọc và hạn chuyển khoản: phần trăm 30–50% tiền hàng (không tính phí giao, làm tròn lên nghìn đồng). Đơn cần cọc khi có một điều kiện đang bật: vòng tự thiết kế, đặt chờ, sản phẩm bật "Cần đặt cọc" (hàng đặt làm, giá trị cao), tạm tính từ một mức.

- Chỉ đơn trả khi nhận hàng mới cọc. Khách chuyển khoản cả đơn thì không cọc.
- Lựa chọn thanh toán ghi rõ số tiền cọc và số còn lại trả khi nhận, trước khi bấm đặt hàng. Tóm tắt đơn có hai dòng cọc trước, trả khi nhận.
- Cần có tài khoản nhận chuyển khoản; chưa có thì web không yêu cầu cọc và không hiện lựa chọn chuyển khoản.
- Không gọi tiền cọc là phí. Không dùng cọc để giữ chỗ cho ưu đãi không có thật.
- Lựa chọn thanh toán nói rõ vì sao đơn cần cọc và hạn chuyển.
- Shop ghi nhận tiền ở chi tiết đơn, sửa được số tiền cọc khi thoả thuận lại với khách.

## 6c. Hạn chuyển khoản và huỷ đơn (11/2026)

Chính sách đầy đủ ở `docs/web/plans/order-flow-2026-11.md` mục 2, hiện cho khách ở `/chinh-sach#huy-don`.

- Đơn chuyển khoản hoặc cần cọc có hạn (mặc định 24 giờ). Quá hạn chưa nhận đủ thì hệ thống huỷ, trả kho. Trang đơn nói rõ giờ hết hạn, không dùng đồng hồ đếm ngược gây áp lực.
- Khách tự huỷ được tới khi shop xác nhận, không cần gọi. Không hỏi giữ chân, không bắt điền lý do dài: chọn một lý do có sẵn.
- Sau khi shop xác nhận: hàng có sẵn hoàn đủ; hàng làm riêng giữ tiền cọc. Đang giao không huỷ, từ chối nhận thì hoàn tiền trừ phí giao.
- Câu chính sách trên trang đơn phải đúng với trạng thái hiện tại, không hiện điều khoản không áp dụng.

## 7. Giữ chân

| Chỗ rơi | Cách giữ |
|---|---|
| Xem rồi thoát vì chưa tin | Ảnh thật, xuất xứ, chính sách đổi trả, cách phân biệt hàng thật |
| Bỏ giỏ | Giữ giỏ trong trình duyệt. Đặt hàng cần tài khoản (11/2026) nên đăng nhập, tạo tài khoản, Google ngay trong bảng giỏ, không mất giỏ |
| Bỏ form đặt hàng | Ít ô, giữ dữ liệu đã nhập, nói rõ phí giao và thời gian giao |
| Mua xong không quay lại | Hướng dẫn dùng và bảo quản, nhắc theo dịp với người đã đồng ý |

## 8. Đo

- Đặt phễu ngay từ đầu: xem sản phẩm → thêm vào giỏ → bắt đầu đặt hàng → đặt thành công → mua lại sau 90 ngày.
- Mỗi khối gợi ý có `utm_content` hoặc tên sự kiện riêng. Tỉ lệ bấm dưới 1% sau 2 tuần thì đổi câu chữ hoặc bỏ.
- Tỉ lệ đặt hàng giảm hơn 10% sau khi thêm một banner hay bước mới thì gỡ khỏi trang đó.
- Giả định chưa kiểm chứng phải ghi rõ, rồi hỏi 3–5 khách thật trước khi làm lớn.
