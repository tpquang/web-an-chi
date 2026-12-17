# Giao diện website

| URL | Trang | Mẫu | Ghi chú |
|---|---|---|---|
| `/` | Trang chủ | | Banner, sản phẩm nổi bật (tối đa 4), slide giới thiệu trầm hương, bài viết nổi bật (tối đa 3, không có thì bài mới). Banner và slide cấu hình ở CMS `/home`, xem `layout.md` mục Trang chủ |
| `/san-pham` | Tất cả sản phẩm | List | Phân trang `?trang=N` |
| `/danh-muc/[slug]` | Danh mục sản phẩm | List | Hướng dẫn chọn, danh mục khác |
| `/san-pham/[slug]` | Chi tiết sản phẩm | Shop | Thêm vào giỏ, link Shopee và TikTok Shop, thông số, sản phẩm cùng danh mục, bài liên quan |
| `/bai-viet` | Tất cả bài viết | List | Hàng chủ đề, phân trang |
| `/chu-de/[slug]` | Chủ đề bài viết | List | |
| `/bai-viet/[slug]` | Bài viết | Read | Mục lục "Trong bài này" ở cột phải, dính khi cuộn (điện thoại: đầu bài), bấm cuộn êm, thẻ sản phẩm trong bài có nút Thêm vào giỏ, 3 bài viết liên quan |
| `/gio-hang` | Giỏ hàng | App | noindex, footer không có link ra sàn |
| `/thanh-toan` | Đặt hàng | App | Không còn trang riêng (11/2026): chuyển 307 về `/gio-hang?dat-hang=1`, mở bảng giỏ ở bước đặt hàng |
| `/don-hang/[code]` | Đơn đã đặt | App | noindex. Khối trạng thái (`components/order/order-status.tsx`): tiến trình 4 bước, hạn chuyển khoản, mã vận đơn, câu chính sách huỷ theo trạng thái, nút Huỷ đơn mở form tại chỗ (lý do chọn sẵn, số điện thoại). Thông tin chuyển khoản có hạn; việc tiếp theo chỉ khi đơn còn chờ |
| `/tra-cuu-don-hang` | Tra cứu đơn | App | noindex, cần mã đơn và số điện thoại. Cùng khối trạng thái, huỷ không hỏi lại số điện thoại |
| `/gioi-thieu` | Giới thiệu | Read | Về chúng tôi (chủ shop duyệt 12/2026): nguồn gốc trầm Phúc Trạch, tinh thần vừa tầm, lời hẹn; tóm tắt giao hàng, đổi trả kèm link chính sách; liên hệ |
| `/dang-nhap`, `/dang-ky` | Đăng nhập, tạo tài khoản | App | noindex, số điện thoại và mật khẩu |
| `/tai-khoan` | Tài khoản | App | noindex, đơn đã đặt, sửa thông tin giao hàng |

**`components/ui`:** `Button` (thêm variant `light`), `IconButton`, `Select` (có ô tìm không dấu), `Badge`, `Field`, `Input`, `Textarea`, `Checkbox`, `RadioGroup`, `QuantityInput`, `Price`, `Tag`, `Toast`, `Spinner`, `Skeleton`, `EmptyState`, `ErrorState`, `PageFrame`, `PageHeader`, `Section` (có `eyebrow`), `Eyebrow`, `PageBreadcrumb`, `Pagination`.

**Header:** logo, Giới thiệu, Sản phẩm, Bài viết, Giỏ hàng, Đăng nhập hoặc Tài khoản, đổi theme. Dưới 720px còn logo, giỏ và nút mở menu dạng drawer (`MobileMenu`). Header dính ở mọi độ rộng.

**Trang chủ:** `HomeBanner`, `IntroSlider` trong `components/home`. Ảnh banner, slide đi qua `/api/site-images/[id]` để `next/image` tối ưu được.

**Trang cuộn theo khối (11/2026, hiện không trang nào dùng):** trang sản phẩm bỏ cuộn khối 12/2026, về mẫu Shop thường bằng `PageFrame`, `Section`: ảnh 7 cột, khối mua 5 cột dính khi cuộn, rồi thông số, mô tả, cách dùng, giao hàng (cột 8, bài viết liên quan cột 4), sản phẩm cùng loại. Phần dưới mô tả bản cuộn khối, giữ để bật lại. Trang sản phẩm từng dùng `SnapPage`, `SnapSection` (`components/ui/snap.tsx`), CSS ở `app/globals.css`. Mỗi khối cao vừa phần màn hình dưới header (`--snap-h`), cuộn thì vào đầu khối kế tiếp. Máy tính có chuột (từ 960×640): `lib/snap-scroll.ts` nhận bánh xe, phím và tự cuộn trong `--d-scroll` (900ms, `--ease-in-out`) vì tốc độ hít của trình duyệt không chỉnh được; điện thoại, màn thấp: hít `proximity` của trình duyệt để đọc khối dài không bị giật. Thời lượng, đường cong của mọi chuyển động theo skill `anchi-motion` (11/2026: thang chậm lại, mềm hơn). Không dùng parallax (bỏ 11/2026): ảnh đứng yên trong khung. Nội dung khối sau hiện dần khi vào màn, khối đang rời màn lùi lên và nhạt đi; tất cả bằng `animation-timeline: view()`, trình duyệt chưa hỗ trợ (Firefox) chỉ không có chuyển động. Khối đầu (`first`) không hiện dần để ảnh chính, giá, nút mua có ngay lúc tải. Màn từ 960px có chấm điều hướng cạnh trái (`SnapNav`), cạnh phải đã có tab giỏ hàng. Trang sản phẩm: khối mua (ảnh vuông giới hạn theo chiều cao màn), Mô tả và thông số, Cách dùng và giao hàng, sản phẩm cùng loại. Giỏ trượt bên phải và nút chat giữ nguyên trên mọi trang. Trang chủ đã thử cuộn khối rồi bỏ (11/2026): cuộn và responsive bình thường bằng `PageFrame`, `Section`.

**Thành phần bán hàng:** `ProductCard`, `ProductGrid`, `ProductImage` (ô có dấu logo khi chưa có ảnh thật), `AddToCart`, `CartButton`, `CartLine`, `OrderSummary`, `MarketplaceLinks`, `PostCard` (bài chưa có ảnh bìa dùng ảnh mặc định của thương hiệu), `TopicNav`, `PostBody`.

**Chờ ngày mở bán:** giờ mở bán sửa ở CMS > Thông tin cửa hàng, mục Mở bán và đặt chờ (`launchAt` trong setting `store`, trống là đã mở bán). Root layout đọc qua `getStore` (cache 60 giây) rồi đưa xuống `LaunchProvider`; component client dùng `useLaunch`, `useLaunchLabel`, server dùng `launchAtOf`, `isPreLaunch` ở `lib/launch.ts`. Trước giờ này: trang chủ ẩn khối sản phẩm nổi bật và có khối đếm ngược dưới banner (`HomeLaunch`); `/san-pham`, `/danh-muc/*`, `/thiet-ke-vong-tay` có dải đếm ngược (`LaunchStrip`); trang sản phẩm có khối `ProductLaunchPanel` thay khối mua, Product schema ghi `PreOrder`. Cờ "Chuyển trang sản phẩm về đếm ngược" (`countdownRedirect`) bật thì `src/proxy.ts` chuyển tạm (307) `/san-pham`, `/san-pham/*`, `/danh-muc/*` về `/countdown` (noindex); proxy tự đọc cài đặt, nhớ 60 giây. API tự quyết đơn là đơn đặt chờ theo cùng giờ này. `LaunchGate` ở trình duyệt tự mở đúng giờ nên không cần deploy vào ngày mở bán; sau giờ mở bán `/countdown` chuyển 308 về trang chủ. Các trang nội dung, tài khoản, tra cứu đơn, chat không đổi.

**Giỏ hàng dạng bảng (11/2026):** `CartLayer` ở root layout. Mọi nút giỏ (header, tab mờ cạnh phải màn máy tính, menu điện thoại) và mọi lần thêm vào giỏ đều mở bảng trượt từ phải; đóng thì trượt ra, điện thoại vuốt sang phải để đóng. Nút "Thanh toán" ở đáy bảng chuyển bảng sang bước "Đặt hàng" ngay trong bảng (theo yêu cầu 11/2026, không tách trang). Chưa đăng nhập thì bước này là đăng nhập (số điện thoại, mật khẩu), đổi được sang tạo tài khoản, và nút Google; xong thì hiện form ngay, không rời bảng. Đã đăng nhập: một cột người nhận, địa chỉ ba ô, email và ghi chú, cách thanh toán, xem lại hàng và tiền; ô bắt buộc có sao đỏ, lỗi chỉ hiện khi bấm Đặt hàng; đáy dính tổng cộng và nút "Đặt hàng". Không có ô nhận tin tiếp thị. Link `checkoutHref` (`/gio-hang?dat-hang=1`) và quay về sau đăng nhập Google mở thẳng bước này. Trước ngày mở bán, khi nhận đặt chờ, trang sản phẩm và giỏ không giới hạn số lượng theo tồn kho (tối đa 99 mỗi dòng). Quy cách ở skill `anchi-ui-ux` `components.md` mục Drawer. Trang `/gio-hang` giữ nguyên cho xem đầy đủ.

**Thiết kế vòng `/thiet-ke-vong-tay`:** điện thoại vào bằng form khởi tạo theo bước (`BraceletSetup`), máy tính có hàng cài đặt gọn `SetupBar` trên khu thiết kế. Bố cục chi tiết ở skill `anchi-ui-ux` `layout.md` mục Thiết kế vòng tay.

**Đặt chờ:** không có nút hay form riêng. Trước ngày mở bán (CMS bật đặt chờ) trang sản phẩm và thiết kế vòng vẫn có nút thêm vào giỏ; `PreorderNote` (`components/cart/preorder-note.tsx`) hiện dưới giỏ hàng, bảng giỏ và bước đặt hàng.

**Đặt cọc:** cách thanh toán ở trang thanh toán lấy từ báo giá (`quote.payment`, `paymentOptions` ở `lib/order.ts`): chưa có tài khoản ngân hàng thì chỉ có trả khi nhận hàng; đơn phải cọc thì lựa chọn trả khi nhận hàng đổi thành "Đặt cọc N%, còn lại trả khi nhận hàng", ghi rõ hai số tiền. Trang đơn và tra cứu đơn hiện khối "Chuyển khoản tiền cọc" với đúng số tiền cọc. Quy tắc ở `anchi-growth` mục 6b.

**Chat với shop:** nút "Nhắn shop" góc phải dưới (`ChatLauncher`), khung chat chỉ tải khi mở. Luôn hiện trên mọi trang, kể cả giỏ và đặt hàng. Khách điền tên, số điện thoại (không bắt buộc) và câu hỏi; đã đăng nhập thì điền sẵn. Lịch sử giữ 1 năm: cookie `anchi-chat` sống 365 ngày, gia hạn mỗi lần dùng chat; tin không phải hôm nay ghi kèm ngày. Gửi 10 tin liên tiếp mà shop chưa trả lời thì ô nhập khoá, hiện câu "đợi shop phản hồi" tới khi có tin của shop.

**Địa chỉ nhận hàng (11/2026):** theo địa giới từ 01/07/2025, không còn quận, huyện: Tỉnh, thành phố → Phường, xã (hai `Select` có tìm không dấu) → Số nhà, tên đường. Dữ liệu tĩnh `public/data/dia-gioi-2025.json` (34 tỉnh, 3.321 xã, nguồn provinces.open-api.vn v2, khoảng 26 KB nén), tải ở trang thanh toán qua `lib/address.ts`. Gửi API vẫn là một chuỗi "số nhà đường, xã, tỉnh"; địa chỉ đã lưu ở tài khoản được tách lại nếu khớp đúng tên xã và tỉnh, không khớp thì để khách chọn. Sửa danh sách khi Nhà nước đổi địa giới.

**Giỏ hàng:** chỉ lưu slug và số lượng trong `localStorage` (`lib/cart.ts`); giá và tồn kho luôn hỏi lại API. Dữ liệu form đặt hàng giữ trong `sessionStorage` của tab, đóng tab thì mất.

**Chỉ có khi dev:** nút đăng nhập nhanh bằng khách mẫu ở `/dang-nhap` và khối điền nhanh ở bước đặt hàng của bảng giỏ, đọc 3 khách đầu trong `sample-data.json` qua `/api/dev/sample-customers` (trả 404 ngoài `next dev`, không trả mật khẩu mẫu). Seed chép từ production không có khách nên khối điền nhanh tự ẩn.

**Ngoại lệ:**

- Xoá một món khỏi giỏ không hỏi xác nhận: thao tác nhỏ, thêm lại được ngay. `confirmDialog` dành cho xoá dữ liệu.

**Thiết kế vòng, chuỗi 108 hạt và đeo thử:** "Loại vòng" (đầu cột phải) có Vòng đơn hoặc Chuỗi 108 hạt quấn 4 vòng, tuỳ chọn tick "Hạt chủ và tua" (`accent`): hạt chủ đặt giữa vòng dưới, xa đoạn vắt chéo, nút chặn và hai dây tua 3 hạt (`tassel.ts`), tính thêm 7 hạt trầm chính vào giá và tồn kho (`rules.mala` ở `apps/api/src/modules/bracelet/bracelet.service.ts`, thiết kế gửi thêm `wraps`). Chuỗi dựng sẵn 108 hạt trầm, tự chọn cỡ hạt cùng loại trầm để quấn gần đúng số vòng. Nút "Đeo thử" nạp bàn tay scan ở `public/models/ban-tay/` (`hand-model.ts`): đo bề mặt da theo lát cắt, phóng theo cỡ cổ tay khách, chuỗi trượt xuống cẳng tay theo trọng lực tới chỗ các vòng ôm vừa (dư thì chùng, thiếu thì dây thun giãn), đoạn cuối vắt chéo ra ngoài để khép vòng (`coil.ts`), bóng đổ lên da. Khi đeo thử chỉ xoay xem, không sửa hạt.

**Vân hạt trên vòng và ảnh hạt bên cạnh (12/2026):** chất liệu có nhiều ảnh vân (tải ở CMS, tối đa 6) thì các hạt cùng loại trên vòng đan xen ngẫu nhiên các ảnh, mỗi hạt còn xoay một góc khác quanh lỗ xâu, nên vòng không lặp một vân. Ảnh hạt ở danh sách chọn, form khởi tạo, thanh hạt đang chọn và chip đang kéo là `BeadThumb`, dựng bằng chính đèn và vật liệu của cảnh vòng (`bead-look.ts`) nên cùng màu với hạt trên vòng; đang dựng thì hiện hạt xám nhạt rồi hiện dần (`--d-base`), máy không có WebGL thì hiện chấm màu `Bead.color`.

**Không chặn độ dài, lưu nháp và sửa vòng:** khách xâu dài ngắn tuỳ ý (dư vòng, thiếu hạt, khác 108 hạt đều lưu được), lệch cỡ tay chỉ hiện gợi ý màu `warn` (`hint` ở `use-bracelet.ts`); chỉ chặn khi vòng trống hoặc shop thiếu hạt, trần chung 200 hạt và charm. API cũng bỏ lỗi `TOO_LONG`, `TOO_SHORT`. Thiết kế đang làm tự lưu vào `localStorage` (`anchi-bracelet-draft`), vào lại trang thì mở thẳng thiết kế cũ. Dòng vòng trong giỏ có nút "Sửa vòng" mở `/thiet-ke-vong-tay?sua=<mã vòng>`: nút lưu đổi thành "Cập nhật vòng trong giỏ", thay đúng dòng đó và giữ số lượng (`cart.replaceBracelet`); "Thôi sửa" biến thiết kế thành vòng mới.
