// Phiên bản chính sách bảo mật (ngày hiệu lực), trùng với PRIVACY_VERSION ở apps/api/src/lib/privacy.ts. Sửa một bên thì sửa cả hai:
// API dùng số này để biết khách đã đồng ý bản hiện hành chưa, trang /chinh-sach-bao-mat hiện ngày hiệu lực
export const PRIVACY_VERSION = "2026-11-30";
export const PRIVACY_EFFECTIVE_LABEL = "30/11/2026";

// Bảng dữ liệu thu thập ở trang chính sách bảo mật. Thêm ô nhập, cookie, dịch vụ bên ngoài mới thì thêm dòng ở đây trước khi chạy
export const COLLECTED_DATA = [
  {
    group: "Tài khoản",
    when: "Khi bạn tạo tài khoản bằng số điện thoại, và mỗi lần đăng nhập",
    data: "Họ tên, số điện thoại, mật khẩu. Mật khẩu được mã hoá một chiều, shop và nhân viên không xem được. Thời điểm và phiên bản chính sách bạn đã đồng ý.",
    purpose: "Đăng nhập, xem lại đơn đã đặt, điền sẵn thông tin khi đặt hàng.",
  },
  {
    group: "Đăng nhập Google",
    when: "Khi bạn bấm Tiếp tục với Google",
    data: "Mã tài khoản Google, email và họ tên mà Google cho biết. Shop không nhận mật khẩu Google của bạn.",
    purpose: "Đăng nhập thay cho mật khẩu. Shop không dùng email này để gửi quảng cáo.",
  },
  {
    group: "Đơn hàng",
    when: "Khi bạn đặt hàng",
    data: "Tên, số điện thoại, địa chỉ người nhận; email và ghi chú nếu bạn nhập; sản phẩm, số tiền, cách thanh toán, trạng thái đơn. Vòng tự thiết kế có thêm số đo cổ tay, loại hạt và lời nhắn trên thiệp nếu có.",
    purpose: "Xác nhận, làm hàng, giao hàng, thu tiền, hoàn tiền, đổi trả, bảo hành; ghi sổ kế toán, thuế theo quy định.",
  },
  {
    group: "Trò chuyện với shop",
    when: "Khi bạn nhắn tin ở khung chat",
    data: "Tên, số điện thoại nếu bạn nhập, nội dung tin nhắn, trang bạn đang xem lúc bắt đầu.",
    purpose: "Trả lời câu hỏi, hỗ trợ đơn hàng.",
  },
  {
    group: "Hoàn tiền",
    when: "Chỉ khi shop cần hoàn tiền cho bạn",
    data: "Số tài khoản, tên ngân hàng và tên chủ tài khoản nhận tiền mà bạn cung cấp.",
    purpose: "Chuyển trả đúng người. Shop không lưu số thẻ, mã OTP hay mật khẩu ngân hàng.",
  },
  {
    group: "Kỹ thuật",
    when: "Khi bạn dùng website",
    data: "Cookie giữ đăng nhập và mã cuộc trò chuyện; giỏ hàng, bản nháp form đặt hàng, chế độ sáng tối, dấu đã đồng ý chính sách (để không hỏi lại khi thêm vào giỏ) lưu ngay trên trình duyệt của bạn; địa chỉ IP dùng tạm để chặn đăng nhập sai nhiều lần và đặt đơn ảo.",
    purpose: "Giữ phiên đăng nhập, giữ giỏ hàng, chống gian lận. Địa chỉ IP không ghi vào hồ sơ khách.",
  },
  {
    group: "Đo lường",
    when: "Khi website bật Google Analytics",
    data: "Trang đã xem, sản phẩm đã xem, thêm vào giỏ, đặt hàng (mã sản phẩm, số lượng, giá), loại thiết bị, khu vực ước tính. Không gồm tên, số điện thoại, địa chỉ.",
    purpose: "Biết trang nào hữu ích để cải thiện website.",
  },
] as const;
