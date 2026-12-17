# Hợp đồng backend (input, output bắt buộc)

File này mô tả những gì `apps/api` phải nhận và phải trả, để sau này viết lại bằng ngôn ngữ khác (dự kiến Rust) mà web và CMS không phải sửa. Bản viết lại đạt yêu cầu khi giữ đúng mọi điều dưới đây.

- Nguồn sự thật cho bảng và cột: `apps/api/prisma/schema.prisma` (30 model). Bản mới dùng lại database và migration hiện có, không đổi tên bảng hay cột.
- File này ghi hành vi nhìn từ ngoài vào: đường dẫn, quyền, input, output, mã lỗi, luật nghiệp vụ. Không ghi cách code bên trong.
- Mỗi lần sửa API thì sửa mục tương ứng và thêm một dòng ở [Nhật ký thay đổi](#nhật-ký-thay-đổi) trong cùng commit (quy tắc ở `CLAUDE.md`).

Ký hiệu: `?` là không bắt buộc, `|` là một trong các giá trị, `[]` là mảng. "Bản ghi đủ cột" là mọi cột thường của model trong schema (không gồm quan hệ), tên cột giữ camelCase.

---

## 1. Quy ước chung

### 1.1 Máy chủ

| Mục | Giá trị |
|---|---|
| Cổng | `PORT`, mặc định 4000 |
| Địa chỉ nghe | production `127.0.0.1`, dev `0.0.0.0` |
| Tiền tố | `/api/v1`, quản trị `/api/v1/admin` |
| Body JSON | tối đa 200 KB |
| CORS | chỉ các origin trong `CORS_ORIGINS` (phân cách dấu phẩy) |
| Header bảo mật | tương đương `helmet()` mặc định |
| `GET /health` | `200 {"status":"ok"}` khi `SELECT 1` chạy được, nếu không `503 {"status":"database_unavailable"}` |

### 1.2 Biến môi trường

| Biến | Bắt buộc | Ghi chú |
|---|---|---|
| `NODE_ENV` | không | `development` \| `test` \| `production`, mặc định `development` |
| `PORT` | không | số nguyên dương, mặc định 4000 |
| `DATABASE_URL` | có | chuỗi kết nối PostgreSQL |
| `CORS_ORIGINS` | không | danh sách origin |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | có | tài khoản chủ shop dự phòng |
| `AUTH_SECRET` | có | ít nhất 32 ký tự, khoá ký token |
| `DEV_LOGIN` | không | `on` \| `off`. Chỉ có tác dụng khi `NODE_ENV` khác `production` |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | không | có đủ cả hai thì báo đơn web mới qua Telegram (mục 3.5) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | không | OAuth client loại Web application. Thiếu một trong hai (chuỗi rỗng tính là thiếu) thì đăng nhập Google tắt: endpoint Google trả 404 |
| `CMS_URL` | không | gốc địa chỉ CMS, để tin báo đơn có link `<CMS_URL>/orders/<id>` |
| `WEB_URL`, `REVALIDATE_SECRET` | không | địa chỉ server Next mà API gọi tới (bỏ `/` cuối) và mã bí mật giống `REVALIDATE_SECRET` của web. Đủ cả hai thì API báo web xoá cache sau khi CMS ghi dữ liệu (mục 7). Thiếu thì web tự làm mới sau 60 giây |

Thiếu biến bắt buộc thì tiến trình dừng ngay khi khởi động.

### 1.3 Dạng response

- Thành công: `{ "data": ... }`, danh sách phân trang có thêm `"meta": { page, limit, total, totalPages }`. `totalPages = max(1, ceil(total/limit))`.
- Xoá thành công: `204` không có body.
- Ngày giờ: chuỗi ISO 8601 UTC có mili giây, ví dụ `"2026-11-28T03:00:00.000Z"`.
- Cột `null` vẫn có mặt với giá trị `null`. Cột `Float` trả số thực, cột `Json` trả nguyên JSON đã lưu.
- `passwordHash` không bao giờ xuất hiện trong output.
- Đếm quan hệ trả dạng `"_count": { "<quan hệ>": n }`.

### 1.4 Phân trang

Query `page` (số nguyên ≥ 1, mặc định 1), `limit` (1–100, mặc định 20). Hàng có cùng giá trị sắp xếp thì dùng thêm `id` tăng dần làm khoá phụ.

### 1.5 Lỗi

Mọi lỗi trả JSON, câu trong `error` là tiếng Việt hiển thị thẳng cho người dùng nên phải giữ nguyên chữ.

| Trường hợp | Status | Body |
|---|---|---|
| Lỗi có chủ đích | theo bảng ở từng endpoint | `{ error, code?, details? }`. Không có `code` thì bỏ hẳn khoá đó |
| Input sai | 400 | `{ error: "Dữ liệu gửi lên chưa đúng", code: "INVALID", issues: [{ path: (string\|number)[], message, code, ... }] }` |
| Trùng giá trị unique | 409 | `{ error: "Giá trị này đã được dùng, ví dụ slug trùng", code: "DUPLICATE" }` |
| Không tìm thấy bản ghi khi sửa, xoá, đọc theo id | 404 | `{ error: "Không tìm thấy", code: "NOT_FOUND" }` |
| Còn khoá ngoại trỏ tới | 409 | `{ error: "Còn dữ liệu khác đang dùng mục này", code: "IN_USE" }` |
| Đường dẫn không có | 404 | `{ error: "Không tìm thấy" }` |
| Lỗi khác | 500 | `{ error: "Lỗi máy chủ" }` |
| Body quá giới hạn hoặc JSON hỏng | 500 | `{ error: "Lỗi máy chủ" }`. Đây là hành vi hiện tại vì lỗi của bộ đọc body chưa được bắt riêng. Bản mới nên trả 413 / 400, và khi đổi thì ghi vào nhật ký |

CMS và web đọc `issues[].path` và `issues[].message` để gắn lỗi vào từng ô của form. `path` phải đúng tên trường theo input, kể cả phần tử mảng (ví dụ `["writeOffs", 0, "quantity"]`).

### 1.6 Kiểu input dùng chung

| Tên | Luật |
|---|---|
| `phone` | trim, bỏ khoảng trắng, `.` và `-`, đổi `+84` đầu thành `0`, sau đó phải khớp `^0\d{9}$`. Lỗi: "Số điện thoại cần đủ 10 chữ số, bắt đầu bằng 0." |
| `slug` | trim, 1–120 ký tự, chuyển: NFD, bỏ dấu, `đ`→`d`, chữ thường, chuỗi ký tự không phải `[a-z0-9]` thành `-`, bỏ `-` ở hai đầu. Rỗng sau khi chuyển là lỗi "Slug cần có chữ hoặc số" |
| `optionalText` | trim, chuỗi rỗng hoặc không gửi thành `null` |
| `optionalUrl` | như `optionalText`, khác null thì phải bắt đầu `http://` hoặc `https://` |
| `imageUrl` | khớp `^/api/media/[a-z0-9]{10,40}$` (không phân biệt hoa thường) hoặc bắt đầu `http(s)://` |
| `vnd` | số nguyên 0 đến 2.000.000.000 (đợt nhập: tới 10.000.000.000) |
| `day` | `YYYY-MM-DD`, hiểu là 12:00 giờ Việt Nam (`T12:00:00+07:00`) |
| `month` | `YYYY-MM`, tháng theo giờ Việt Nam (UTC+7) |

### 1.7 Giới hạn lần thử (trong bộ nhớ, theo tiến trình)

Đếm số lần thất bại trong một cửa sổ thời gian. Vượt ngưỡng thì trả `429` với `code: "TOO_MANY_ATTEMPTS"`. Cửa sổ bắt đầu từ lần thất bại đầu tiên.

| Nơi dùng | Khoá | Ngưỡng | Cửa sổ | Câu báo |
|---|---|---|---|---|
| Đăng nhập admin | IP | 10 | 15 phút | "Bạn đã nhập sai nhiều lần. Vui lòng thử lại sau 15 phút." |
| Đăng nhập khách | số điện thoại | 8 | 15 phút | như trên |
| Đổi, đặt mật khẩu khách (`POST /account/password`) sai mật khẩu hiện tại | id khách (chung bộ đếm với đăng nhập khách) | 8 | 15 phút | như trên |
| Đăng nhập Google (`POST /account/google`) đổi code lỗi | IP | 20 | 15 phút | "Bạn thử đăng nhập Google nhiều lần quá. Đợi 15 phút rồi thử lại." |
| Đặt đơn | IP, đếm cả đơn thành công | 5 | 10 phút | "Bạn đặt nhiều đơn quá nhanh. Đợi ít phút rồi thử lại, hoặc nhắn shop để được hỗ trợ." |
| Khách huỷ đơn sai số điện thoại | IP | 8 | 15 phút | "Bạn nhập sai nhiều lần. Đợi 15 phút hoặc nhắn shop để huỷ đơn." |
| Cổng nhà cung cấp | một khoá chung | 30 | 15 phút | "Nhập sai mã nhiều lần. Vui lòng thử lại sau 15 phút." |
| Chat của khách | hash khách, đếm mọi tin | 30 | 5 phút | "Bạn gửi nhanh quá. Đợi một chút rồi gửi tiếp nhé." |
| Tra cứu đơn (`POST /orders/lookup`) không khớp | IP | 10 | 15 phút | "Bạn tra cứu sai nhiều lần. Đợi 15 phút hoặc nhắn shop để được hỗ trợ." |

Chat còn một giới hạn riêng không theo thời gian, xem mục 3.7: tối đa 10 tin khách liên tiếp khi nhân viên chưa trả lời.

IP khách: nếu kết nối đến từ `127.0.0.1`, `::1` hoặc `::ffff:127.0.0.1` và có header `X-Real-IP` thì lấy header đó, nếu không thì lấy IP kết nối.

---

## 2. Xác thực

### 2.1 Token (phải tương thích ngược để phiên đang dùng không bị đăng xuất)

- Dạng: `<payload>.<signature>`.
- `payload` = base64url (không padding) của JSON `{"sub":"<id>","kind":"admin"|"customer","exp":<giây unix>}`, token khách có thêm `"ver":<Customer.sessionVersion lúc cấp>` (token cũ không có `ver` thì coi là 0).
- `signature` = base64url (không padding) của HMAC-SHA256(`AUTH_SECRET`, chuỗi `payload`).
- Gửi qua header `Authorization: Bearer <token>`.
- Token hợp lệ khi: chữ ký đúng (so sánh thời gian hằng), `exp` là số và `exp*1000 ≥ now`, `kind` đúng loại cần.
- Thời hạn: admin 12 giờ, khách 30 ngày.
- Response cấp token: `{ "data": { "token": "...", "expiresAt": "<ISO>" } }`.

### 2.2 Mật khẩu (phải đọc được hash cũ)

- Dạng lưu: `scrypt$<salt hex 32 ký tự>$<hash hex 128 ký tự>`.
- Salt: 16 byte ngẫu nhiên, viết hex. Lưu ý: chuỗi hex của salt được dùng trực tiếp làm salt (dạng chuỗi UTF-8), không giải hex.
- Tham số scrypt mặc định của Node: N=16384, r=8, p=1, độ dài khoá 64 byte.
- So sánh thời gian hằng. Dạng lưu khác `scrypt$...` coi như sai mật khẩu.

### 2.3 Quản trị

- `requireAdmin`: token `kind=admin`, `sub` là id `StaffUser`. Nhân viên không tồn tại hoặc `active=false` thì `401 UNAUTHORIZED` "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.". Nhờ vậy khoá nhân viên là token cũ mất hiệu lực ngay.
- Bối cảnh nhân viên: `{ id, email, name, role: "OWNER"|"SALES", permissions }`.

### 2.4 Ma trận quyền

Mỗi mục có mức `none` \| `view` \| `edit` \| `delete`, mức cao gồm mức thấp. `OWNER` luôn `delete` tất cả. Request `GET`, `HEAD` cần `view`; `DELETE` (trừ đường dẫn kết thúc `/model`, là gỡ file 3D) và `POST` đường dẫn kết thúc `/cleanup` cần `delete`; còn lại cần `edit`. Xét theo đoạn đầu của đường dẫn sau `/admin/`.

| Mục | Nhãn | Đoạn đường dẫn | Mặc định SALES |
|---|---|---|---|
| `dashboard` | Tổng quan | `dashboard` | view |
| `orders` | Đơn hàng, khách hàng | `orders`, `customers` | edit |
| `products` | Sản phẩm, danh mục, hạt | `products`, `categories`, `featured`, `bead-textures` | edit |
| `inventory` | Kho, đóng gói, kiểm kho | `materials`, `recipes`, `pack`, `pack-runs`, `movements`, `gifts` | none |
| `batches` | Đợt nhập hàng, nhà cung cấp | `batches`, `suppliers` | none |
| `finance` | Chi phí, lợi nhuận | `expenses`, `reports` | none |
| `posts` | Bài viết, trang nội dung | `posts`, `post-categories`, `pages` | edit |
| `home` | Trang chủ, cài đặt SEO | `home`, `site-images`, `seo-pages` | none |
| `inbox` | Hộp thư | `inbox` | edit |

Trường hợp riêng:

- `store`, `staff`: chỉ OWNER. SALES nhận `403 FORBIDDEN` với câu "Chỉ chủ shop sửa thông tin cửa hàng." và "Chỉ chủ shop quản lý tài khoản nhân viên.".
- `media`: cho qua nếu một trong `products`, `posts`, `home` đạt mức cần, nếu không thì `403` "Bạn chưa có quyền tải ảnh.".
- Đoạn không có trong bảng (ví dụ `me`): cho qua.
- Thiếu quyền: `403 FORBIDDEN`, câu "Bạn chưa có quyền xem mục này." (cần view), "Bạn chỉ có quyền xem mục này." (cần edit) hoặc "Bạn chưa có quyền xoá ở mục này." (cần delete).
- `permissions` lưu JSON, khoá lạ bỏ qua, khoá thiếu hoặc giá trị sai lấy mặc định SALES.

### 2.5 Khách

- `requireCustomer`: token `kind=customer` và `ver` bằng `Customer.sessionVersion` hiện tại, sai thì `401 UNAUTHORIZED` "Bạn cần đăng nhập lại.". Đổi, đặt mật khẩu hoặc nhân viên đặt lại mật khẩu tăng `sessionVersion`, mọi token cũ hết hiệu lực.
- Một số endpoint công khai đọc token khách nếu có (`customerIdFrom`), token sai thì coi như khách vãng lai, không báo lỗi.

### 2.6 Khách chat

Header `X-Visitor-Key` khớp `^[\w-]{32,128}$`, sai thì `400 BAD_VISITOR` "Phiên chat không hợp lệ. Bạn tải lại trang giúp shop.". API chỉ lưu `sha256(key)` dạng hex ở `Conversation.visitorKeyHash`.

---

## 3. Endpoint công khai (`/api/v1`)

### 3.1 Danh mục, sản phẩm

Sản phẩm "đang hiện" (`visibleProduct`): `status` là `COMING_SOON`, `ACTIVE` hoặc `PAUSED`, `priceVnd > 0`, `type ≠ SUPPLY`. Chỉ `ACTIVE` đặt được (mục 4.3). `DRAFT` không hiện ở mọi endpoint công khai.

`productInclude` = bản ghi Product đủ cột + `category: {id,name,slug}` + `images[]` (đủ cột, theo `position` tăng dần).

| Method, đường dẫn | Input | Output `data` | Lỗi |
|---|---|---|---|
| `GET /categories` | | Category[] đủ cột + `_count.products` (chỉ đếm sản phẩm đang hiện), sắp theo `position`, `name` | |
| `GET /categories/:slug` | | Category đủ cột | 404 "Không tìm thấy danh mục" |
| `GET /products` | query: `page`, `limit`, `category?` (slug), `featured?` (đúng: `true` `1` `yes` `on` `y` `enabled`; sai: `false` `0` `no` `off` `n` `disabled`; không phân biệt hoa thường), `slugs?` (slug cách nhau dấu phẩy), `exclude?` (slug) | Product[] theo `productInclude`, tồn kho thật (mục 6.3), sắp `createdAt` giảm dần + meta | |
| `GET /products/:slug` | | Product theo `productInclude` + `posts[]` (tối đa 4 bài đang hiện theo mục 3.2, `publishedAt` giảm dần, `{title,slug,excerpt,publishedAt}`), tồn kho thật, `modelFile: { updatedAt } | null` | 404 "Không tìm thấy sản phẩm" |
| `GET /products/:slug/model` | | byte `.glb` của sản phẩm đang hiện, `content-type: model/gltf-binary`, `cache-control: public, max-age=31536000, immutable` (web gọi kèm `?v=<updatedAt>`) | 404 "Sản phẩm chưa có file 3D" |

### 3.2 Bài viết

Bài "đang hiện": `status=PUBLISHED` và `publishedAt ≤ now`.

| Method, đường dẫn | Input | Output `data` | Lỗi |
|---|---|---|---|
| `GET /post-categories` | | PostCategory[] đủ cột + `_count.posts` (chỉ bài đang hiện) | |
| `GET /post-categories/:slug` | | PostCategory đủ cột | 404 "Không tìm thấy chủ đề" |
| `GET /posts` | query: `page`, `limit`, `category?`, `featured?`, `exclude?` | `{id,title,slug,excerpt,coverUrl,authorName,publishedAt,updatedAt,noindex,category:{name,slug}}`[], sắp `publishedAt` giảm dần + meta | |
| `GET /posts/:slug` | | Post đủ cột + `category:{name,slug}` + `products[]` (tối đa 3, sản phẩm đang hiện, theo `productInclude`) | 404 "Không tìm thấy bài viết" |

### 3.2b Trang tự soạn

| Method, đường dẫn | Output `data` | Lỗi |
|---|---|---|
| `GET /pages` | trang PUBLISHED `[{ title, slug, showInFooter, noindex, updatedAt }]`, sắp `position`, `title` | |
| `GET /pages/:slug` | Page PUBLISHED, bỏ `id`, `status`, `showInFooter`, `position`, `focusKeyword`, `createdAt`. Có `format` (`TEXT` hoặc `HTML`); `HTML` thì `content` đã lọc lại theo danh sách thẻ ở Page input | 404 "Không tìm thấy trang" |

### 3.3 Cài đặt, ảnh

| Method, đường dẫn | Output |
|---|---|
| `GET /settings/store` | Store (mục 6.5), chưa có hoặc sai dạng thì trả bản mặc định |
| `GET /settings/redirects` | `{ "/san-pham/cu": "/san-pham/moi", ... }` |
| `GET /settings/home` | `{ banner, slides[] }` dạng công khai (mục 6.6) |
| `GET /settings/seo-pages` | `{ [key]: { title, description, absoluteTitle, noindex, ogTitle, ogDescription, ogImageUrl } }` (mục 6.7) |
| `GET /settings/images/:id` | byte ảnh SiteImage |
| `GET /media/:id` | byte ảnh MediaImage |
| `GET /bead-textures/:id` | byte ảnh vân BeadTexture |

Mọi endpoint trả byte ảnh: header `content-type` theo mime đã lưu, `cache-control: public, max-age=31536000, immutable`, `cross-origin-resource-policy: cross-origin`. Không có thì `404 NOT_FOUND` ("Không tìm thấy ảnh." hoặc "Không tìm thấy ảnh vân.").

### 3.4 Vòng tự thiết kế

`GET /bracelet` trả `{ rules, beads[] }`.

- `rules` là hằng số, phải trả y hệt:

```json
{
  "wristCm": { "min": 8, "max": 25 }, "maxLengthMm": 300, "minBeads": 8, "maxBeads": 200,
  "mala": { "beads": 108, "wraps": [4], "maxCharms": 12, "maxLengthMm": 1400, "recommendedSizeMm": 6,
            "accentBeads": [{ "name": "Hạt chủ", "sizeMm": 8, "count": 1 }, { "name": "Hạt tua", "sizeMm": 6, "count": 6 }] },
  "feeVnd": 0, "leadTime": "Khoảng 2 tuần làm vòng, chưa tính thời gian giao",
  "cords": [{ "id": "thun", "name": "Dây thun" }, { "id": "du", "name": "Dây dù thắt nút rút" }, { "id": "cuoc", "name": "Dây cước bọc" }],
  "fits": [{ "id": "om", "name": "Ôm tay", "easeCm": 1 }, { "id": "vua", "name": "Vừa tay", "easeCm": 1.5 }, { "id": "rong", "name": "Rộng", "easeCm": 2 }]
}
```

- `beads[]`: hạt `active=true`, sắp `position`, `sizeMm`. Mỗi hạt `{ id, name, slug, kind, material, sizeMm, priceVnd, color, finish, note, stock, textures }`. `stock` lấy từ `Material.stock` của nguyên liệu gắn với hạt, chưa gắn thì 0. `textures` là mảng `{ id, version, roughness, brightness }` các ảnh vân theo `material` của hạt, sắp `createdAt` tăng dần (ảnh cũ nhất trước), chưa có thì `[]`. `version` = `updatedAt` tính bằng mili giây.

Input thiết kế vòng (`design`), dùng trong giỏ và đơn:

| Trường | Luật |
|---|---|
| `beads` | mảng slug hạt, mỗi slug 1–80 ký tự, 1–200 phần tử |
| `cord` | `thun` \| `du` \| `cuoc` |
| `fit` | `om` \| `vua` \| `rong` |
| `wristCm` | 8–25 (vòng đơn xuống tới cỡ em bé; web không cho chỉnh khi là chuỗi 108 hạt, vẫn gửi số đang có) |
| `wraps?` | chỉ nhận `4` (chuỗi 108 hạt) |
| `accent?` | boolean, có hạt chủ và tua |
| `gift?` | `{ box?: bool, wrap?: bool, card?: string ≤200 }` |
| `note?` | string ≤300 |

### 3.5 Giỏ hàng và đặt đơn

**`POST /cart/quote`**, body `{ items: CartItem[] }`.

`CartItem` = `{ slug: 1–120 ký tự, quantity: 1–99, design?: Design }`, 1–50 dòng. Có `design` thì là vòng tự thiết kế, `slug` chỉ là khoá dòng.

Output:

```text
{
  lines: [{ slug, quantity, problem: null | "UNAVAILABLE" | "COMING_SOON" | "PAUSED" | "OUT_OF_STOCK" | "NOT_ENOUGH",
            product: null | { id, name, categoryName, image: ProductImage | null, unitPriceVnd, stock },
            lineTotalVnd,
            design: null | { ...design, beadDetails: [{slug,name,sizeMm,priceVnd}], accentBeads?: [{role,slug,name,sizeMm,priceVnd,count}],
                             cordName, fitName, lengthMm, beadsVnd } }],
  preorder: bool,
  backorder: bool,
  preorderClosed: bool,
  payment: { bankTransfer: bool, deposit: null | { percent, amountVnd, reasons: string[] }, holdHours },
  subtotalVnd, shippingVnd, totalVnd,
  shipping: { flatFeeVnd, freeFromVnd, eta },
  canCheckout: bool
}
```

Luật tính (xem thêm mục 6):

1. Gộp các dòng trùng `slug`, cộng `quantity`.
2. Dòng thường: tìm sản phẩm đang hiện theo slug. Không có thì `UNAVAILABLE`. `status = COMING_SOON` thì `COMING_SOON`, `status = PAUSED` thì `PAUSED`; hai lỗi này có `lineTotalVnd = 0`, không đổi thành đơn chờ (đơn bị chặn 409 `CART_CHANGED` như các lỗi dòng khác). `stock = 0` thì `OUT_OF_STOCK`, `quantity > stock` thì `NOT_ENOUGH`.
3. Dòng vòng tự thiết kế: hạt thiếu hoặc không active thì `UNAVAILABLE`, `product=null`. Giá = tổng giá từng hạt + giá hạt chủ và tua + `feeVnd`. Hạt chủ và tua (chỉ khi `wraps` và `accent`): mỗi phần trong `rules.mala.accentBeads` lấy hạt active loại `BEAD` cùng `material` với hạt chính (hạt `BEAD` xuất hiện nhiều nhất trên vòng), đúng `sizeMm`; loại đó không có cỡ ấy thì lấy cỡ gần nhất (bằng nhau thì cỡ nhỏ hơn). Giá cộng `priceVnd × count` từng phần, tồn kho (`stock` của dòng) tính cả các hạt này. `accentBeads` trong `design` ghi lại từng phần (`role` là `name` của phần). `id` sản phẩm là `"bracelet"`, `categoryName` là `"Vòng tự thiết kế"`, `image` là `null`. `stock` là số vòng làm được sau khi trừ hạt đã giữ cho các vòng phía trước trong giỏ.
4. `lineTotalVnd` = đơn giá × số lượng, riêng `OUT_OF_STOCK` thì 0.
5. `backorder` = sau giờ mở bán (hoặc không có ngày mở bán) và có dòng `OUT_OF_STOCK` hoặc `NOT_ENOUGH`. `preorder` = (trước giờ mở bán và shop bật đặt chờ) hoặc `backorder`. Khi `preorder=true`: bỏ lỗi `OUT_OF_STOCK`, `NOT_ENOUGH` và tính đủ tiền dòng đó. Vì vậy sau giờ mở bán, hết hàng không bao giờ chặn đặt hàng: đơn thành PREORDER (Chờ chuẩn bị), chưa trừ kho.
6. `preorderClosed` = trước giờ mở bán và shop tắt đặt chờ.
7. `canCheckout` = mọi dòng `problem=null` và không `preorderClosed`.

Tên vòng: chuỗi 108 hạt là `"Chuỗi 108 hạt <chất liệu chữ thường> quấn 4 vòng[ có hạt chủ và tua]"`, vòng thường là `"Vòng tự thiết kế <chất liệu chữ thường> <số hạt> hạt"`. Chất liệu lấy từ hạt loại `BEAD` xuất hiện nhiều nhất.

**`POST /orders`** bắt buộc đăng nhập: không có phiên khách hợp lệ thì 401 `LOGIN_REQUIRED` "Bạn đăng nhập để đặt hàng.". Tài khoản chưa đồng ý chính sách bảo mật bản hiện hành (`privacyVersion` khác `PRIVACY_VERSION`) thì phải gửi `acceptPrivacy: true`, thiếu thì 400 `PRIVACY_REQUIRED` "Bạn đánh dấu đồng ý chính sách bảo mật để shop xử lý thông tin giao hàng."; có thì ghi đồng ý nguồn `checkout`. Tài khoản chưa có số điện thoại (tạo qua Google) thì nhận số của đơn nếu số đó chưa thuộc hồ sơ khác. Đơn luôn gắn vào tài khoản đang đăng nhập. Tạo đơn mới xong (không tính lần gửi lại cùng `idempotencyKey`) thì gửi Telegram `sendMessage` tới `TELEGRAM_CHAT_ID`: dòng đầu "Đơn mới" hoặc "Đơn đặt chờ" + mã + tổng tiền + cách trả, rồi tên · số điện thoại, địa chỉ, ghi chú, link CMS. Không chờ, timeout 5 giây, lỗi chỉ ghi log, không ảnh hưởng response.

| Trường | Luật |
|---|---|
| `idempotencyKey` | UUID |
| `customer.name` | trim, 2–80, lỗi "Vui lòng nhập họ tên người nhận." |
| `customer.phone` | `phone` |
| `acceptPrivacy?` | boolean |
| `customer.email?` | rỗng thành `null`, nếu không phải email hợp lệ, lỗi "Email chưa đúng định dạng, ví dụ ten@gmail.com." |
| `customer.address` | trim, 10–300, lỗi "Vui lòng nhập địa chỉ đủ số nhà, đường, phường, tỉnh." |
| `customer.note?` | trim ≤500, rỗng thành `null` |
| `marketingConsent` | boolean, mặc định `false` |
| `paymentMethod` | `COD` \| `BANK_TRANSFER` |
| `items` | `CartItem[]` |
| `expectedTotalVnd?` | số nguyên ≥ 0 |

Output: `201 { data: { code } }` khi tạo mới, `200 { data: { code } }` khi `idempotencyKey` đã có đơn (trả lại đơn cũ, kể cả khi hai request cùng khoá chạy song song).

Thứ tự kiểm tra và lỗi:

| Điều kiện | Status | code | Câu |
|---|---|---|---|
| Quá giới hạn đặt đơn | 429 | TOO_MANY_ATTEMPTS | mục 1.7 |
| `expectedTotalVnd` khác `totalVnd` báo giá lại | 409 | PRICE_CHANGED | "Giá hoặc phí giao vừa thay đổi. Bạn xem lại tổng tiền rồi đặt hàng." |
| `preorderClosed` | 403 | PREORDER_OFF | "Shop đang tạm ngừng nhận đặt chờ. Bạn nhắn shop để được tư vấn." |
| Chuyển khoản mà shop chưa có tài khoản ngân hàng | 400 | NO_BANK | "Shop chưa nhận chuyển khoản. Bạn chọn trả tiền khi nhận hàng." |
| Phải chuyển tiền và số điện thoại đã có ≥ 3 đơn PENDING/PREORDER còn hạn thanh toán | 429 | TOO_MANY_UNPAID | "Số điện thoại này đang có nhiều đơn chờ chuyển khoản. Bạn chuyển khoản hoặc huỷ bớt đơn cũ, hoặc chọn trả khi nhận hàng." |
| Có dòng lỗi | 409 | CART_CHANGED | "Một số sản phẩm trong giỏ đã thay đổi. Vui lòng xem lại giỏ hàng.", `details` = các dòng lỗi |
| Trừ kho thất bại do đơn khác vừa mua | 409 | CART_CHANGED | "<câu thiếu hàng> Vui lòng xem lại giỏ hàng.", `details: []` |

Việc phải làm trong một transaction:

1. Tiền cọc = `payment.deposit.amountVnd` khi `COD`, chuyển khoản thì 0.
2. Phải chuyển tiền (`BANK_TRANSFER` hoặc cọc > 0) thì `paymentDueAt = now + holdHours`.
3. Có token khách: cập nhật tài khoản đó (điền `address` nếu đang trống, `email` nếu đang trống và khách có nhập, `marketingConsent=true` nếu khách đồng ý). Không có token: upsert Customer theo `phone` (tạo mới đủ thông tin; cập nhật `name`, `address`, `email` nếu có nhập, `marketingConsent=true` nếu đồng ý, không bao giờ tự gỡ đồng ý).
4. Tạo Order: `code` (mục 6.1), `status=PREORDER` nếu là đặt chờ, nếu không thì mặc định `PENDING`. Ghi các khoản tiền từ báo giá. Mỗi dòng OrderItem ghi `productName`, `unitPriceVnd`, `unitCostVnd` (giá vốn lúc bán, mục 6.3), `quantity`. Dòng thường có `productId`, dòng vòng có `design` = bản chụp thiết kế.
5. Ghi OrderEvent `CREATED`, actor "Khách".
6. Không phải đặt chờ thì trừ kho (mục 6.3).
7. Sau commit: phát sự kiện `order` kiểu `created` (mục 5).

**`GET /orders/:code`** (mã không phân biệt hoa thường). Trang cảm ơn chỉ có mã đơn, nên output không có tên, điện thoại, địa chỉ.

`PublicOrder`:

```text
{ code, createdAt, status, paymentMethod, paymentStatus, subtotalVnd, shippingVnd, totalVnd, depositVnd, paidVnd,
  paymentDueAt, refundVnd, refundedAt, cancelReason, cancelledBy, carrier, trackingCode,
  items: [{ productName, unitPriceVnd, quantity }],
  timeline: [{ status, at }],        // chỉ sự kiện CREATED và STATUS, theo thời gian tăng dần
  amountDue,                          // mục 6.2
  canCancel,                          // status là PENDING hoặc PREORDER
  madeToOrder,                        // có dòng vòng tự thiết kế hoặc sản phẩm requiresDeposit
  payment: null | { bankName, accountNumber, accountName, transferNote: code, amountVnd: amountDue, deposit: paymentMethod == "COD" } }
```

`payment` là `null` khi `amountDue = 0`, đơn CANCELLED hoặc RETURNED, hoặc shop chưa có tài khoản ngân hàng. Không tìm thấy thì 404 "Không tìm thấy đơn hàng".

**`POST /orders/lookup`**, body `{ code: trim ≥4, phone }`. Output `PublicOrder` + `customerName`, `address`. Không khớp thì 404 "Không tìm thấy đơn với mã và số điện thoại này. Bạn kiểm tra lại giúp shop." (cùng một câu cho mọi trường hợp).

**`POST /orders/:code/cancel`**, body `{ phone, reason: trim 2–300 }` (lỗi reason "Chọn lý do huỷ."). Số điện thoại không khớp thì đếm một lần thất bại và trả 404 `PHONE_MISMATCH` "Số điện thoại không khớp với đơn này. Bạn nhập số đã dùng khi đặt hàng.". Khớp thì huỷ với actor khách (mục 6.4), phát sự kiện `order` kiểu `cancelled`, trả `PublicOrder` mới.

### 3.6 Tài khoản khách (`/account`)

| Method, đường dẫn | Input | Output `data` | Lỗi |
|---|---|---|---|
| `POST /register` | `{ name: trim 2–80, phone, password: 8–100, orderCode?, acceptPrivacy: true }` (thiếu: "Bạn tích ô đồng ý Chính sách mua hàng và Chính sách bảo mật để tiếp tục.") | `201` token khách, ghi đồng ý nguồn `register` | 409 `ACCOUNT_EXISTS` "Số điện thoại này đã có tài khoản. Bạn đăng nhập bằng mật khẩu đã tạo." · 409 `NEEDS_ORDER_CODE` "Số này đã từng đặt hàng tại shop. Bạn nhập mã một đơn đã đặt để xác nhận là chủ số điện thoại." |
| `POST /login` | `{ phone, password, acceptPrivacy: true }` (thiếu: 400 `INVALID`, issue `acceptPrivacy` "Bạn tích ô đồng ý Chính sách mua hàng và Chính sách bảo mật để tiếp tục.") | token khách; tài khoản chưa đồng ý bản hiện hành thì ghi đồng ý nguồn `login` | 401 `BAD_CREDENTIALS` "Số điện thoại hoặc mật khẩu chưa đúng." · 429 |
| `POST /dev-login` | `{ phone? }` | token khách | chỉ có khi `DEV_LOGIN=on` và không phải production. 404 khi chưa có khách |
| `GET /me` | token khách | `{ name, phone (null khi tạo qua Google), email, address, marketingConsent, hasPassword, google, privacyConsent (đã đồng ý bản hiện hành), orders: [{ code, createdAt, status, paymentMethod, paymentStatus, totalVnd, items: [{productName, quantity}] }] }`, đơn mới nhất trước | 401 |
| `PATCH /me` | `{ name: 2–80, email? (rỗng→null), address? (≤300, rỗng→null), marketingConsent: bool, phone? (rỗng hoặc `phone`) }` | `{ ok: true }`. `phone` chỉ nhận khi tài khoản chưa có số | 401 · 409 `PHONE_TAKEN` "Số này đã có hồ sơ ở shop. Bạn nhắn shop để gộp hai tài khoản." |
| `POST /password` | `{ currentPassword?: ≤100 (bỏ trống khi tài khoản chưa có mật khẩu), newPassword: 8–100 }` | token khách mới (đã tăng `sessionVersion`, thiết bị khác bị đăng xuất) | 401 · 400 `BAD_CURRENT_PASSWORD` "Mật khẩu hiện tại chưa đúng." · 429 |
| `GET /google` | | `{ clientId }` | 404 "Chưa bật đăng nhập Google." |
| `POST /google` | `{ code: 1–2000, codeVerifier: 43–128, redirectUri: url, acceptPrivacy: true }` (thiếu: 400 `INVALID` "Bạn tích ô đồng ý Chính sách mua hàng và Chính sách bảo mật để tiếp tục."), đọc token khách nếu có | token khách; `201` khi tạo khách mới (`phone=null`). Mọi nhánh (khách mới, khách đã gắn, gắn vào tài khoản đang đăng nhập) ghi đồng ý nguồn `google` khi tài khoản chưa đồng ý bản hiện hành | 404 khi tắt · 502 `GOOGLE_UNREACHABLE` "Không kết nối được Google. Bạn thử lại sau ít phút." · 400 `GOOGLE_BAD_CODE` "Phiên đăng nhập Google đã hết hạn. Bạn bấm đăng nhập Google lại." · 400 `GOOGLE_BAD_TOKEN` "Google trả về thông tin không hợp lệ. Bạn thử đăng nhập lại." · 409 `GOOGLE_LINKED_ELSEWHERE` "Tài khoản Google này đã gắn với một tài khoản khác ở shop. Bạn đăng xuất rồi đăng nhập bằng Google." · 429 |

Google: API đổi `code` ở `https://oauth2.googleapis.com/token`, đọc `id_token`, kiểm `iss` (`accounts.google.com`), `aud` = client id, `exp`, chỉ lấy email khi `email_verified`. Đã có khách gắn `googleSub` thì đăng nhập vào khách đó; đang đăng nhập thì gắn `googleSub` vào tài khoản hiện tại (điền email nếu trống); còn lại tạo khách mới tên Google (hoặc "Khách Google"). Không gộp theo email.

Đăng ký: số đã có Customer (từng đặt hàng) nhưng chưa có mật khẩu thì cần `orderCode` là mã một đơn của khách đó, đúng thì đặt mật khẩu và cập nhật tên vào hồ sơ cũ. Đăng nhập đúng thì xoá bộ đếm sai của số đó.

### 3.7 Chat của khách (`/chat`, cần `X-Visitor-Key`)

Hội thoại công khai: `{ id, name, status, unreadForCustomer }`; riêng `GET /conversation` trả thêm `unanswered` (số tin khách gửi sau tin `STAFF` gần nhất, hoặc từ đầu nếu chưa có) và `unansweredMax` (= 10). Tin công khai: `{ id, sender, body, createdAt, staff: { name } | null }`. Nội dung tin: trim 1–2000 ký tự (lỗi "Bạn nhập nội dung tin nhắn." / "Tin nhắn dài quá, tối đa 2.000 ký tự.").

| Method, đường dẫn | Input | Output `data` | Ghi chú |
|---|---|---|---|
| `GET /conversation` | | `{ conversation, messages[] }`: 200 tin mới nhất có `createdAt` trong 365 ngày, sắp cũ tới mới | 404 "Chưa có cuộc trò chuyện." |
| `POST /start` | `{ name: trim 2–80, phone? (rỗng hoặc phone), body, pageUrl? ≤300 }` | `201 { id }` | Chưa có hội thoại thì tạo, gắn `customerId` theo token khách, nếu không có token thì theo số điện thoại |
| `POST /messages` | `{ body }` | `201` tin vừa tạo | 404 khi chưa có hội thoại |
| `POST /read` | | `{ ok: true }` | đặt `unreadForCustomer=0` |
| `GET /stream` | | SSE, kênh của hội thoại (mục 5) | 404 khi chưa có hội thoại |

Giới hạn chờ trả lời (cả `POST /start` với hội thoại đã có và `POST /messages`): trong transaction có khoá dòng hội thoại (`SELECT ... FOR UPDATE`), nếu `unanswered >= 10` thì `429 CHAT_WAIT_REPLY` "Bạn đã gửi 10 tin liên tiếp. Shop sẽ trả lời sớm, bạn đợi shop phản hồi rồi nhắn tiếp nhé." và không tạo tin. Tin `SYSTEM` không tính là trả lời, không tính vào `unanswered`.

Khi khách gửi tin: tạo ChatMessage `sender=CUSTOMER`. Cập nhật hội thoại: `unreadForStaff += 1`, `lastMessageAt`, `lastMessage` = 200 ký tự đầu, `status=OPEN`. Phát sự kiện `message` với `{ message, conversation }` (hội thoại đủ cột).

### 3.8 Cổng nhà cung cấp

`POST /supplier/orders`, body `{ code: ≤64 }`. Mã được chuẩn hoá: viết hoa, bỏ mọi ký tự không phải `A-Z0-9`. Tìm nhà cung cấp `active=true` có mã đó. Sai thì 401 `BAD_CODE` "Mã giới thiệu không đúng hoặc đã ngừng dùng.".

Output (header `cache-control: no-store`): `{ supplier: { name }, batches: [{ id, name, status, orderedAt, receivedAt, lines: [{ id, quantity, totalCostVnd, inputKg, pricePerKgVnd, material: { name, unit } }] }] }`. Chỉ đợt `ORDERED`, `RECEIVED`, sắp `orderedAt` giảm dần (null cuối), rồi `createdAt` giảm dần. Không bao giờ trả vốn, phí, chi phí khác, hao hụt, kế hoạch bán.

---

## 4. Endpoint quản trị (`/api/v1/admin`)

Trừ `login` và `dev-login`, mọi endpoint cần `requireAdmin` + ma trận quyền (mục 2.4). Request không phải GET, HEAD trả status < 400 thì kích hoạt báo web xoá cache (mục 7). "404" ở bảng dưới là lỗi `NOT_FOUND` chung khi id không có.

### 4.1 Đăng nhập, phiên

| Method, đường dẫn | Input | Output `data` |
|---|---|---|
| `POST /login` | `{ email, password }` | token admin |
| `POST /dev-login` | | token admin của chủ shop (chỉ khi bật DEV_LOGIN) |
| `GET /me` | | `StaffContext`, `meta.modules = [{ key, label }]` theo bảng mục 2.4 |

Đăng nhập: tìm StaffUser theo email (trim, chữ thường), `active` và đúng mật khẩu thì cấp token. Nếu không, so với `ADMIN_EMAIL`/`ADMIN_PASSWORD` (email không phân biệt hoa thường, so sánh thời gian hằng). Khớp thì lấy StaffUser chủ shop, chưa có thì tạo `{ email, name: "Chủ shop", role: OWNER }` với hash của `ADMIN_PASSWORD`. Chủ shop đó đang bị khoá thì coi như sai. Sai thì 401 `BAD_CREDENTIALS` "Tài khoản hoặc mật khẩu chưa đúng.". Đúng thì xoá bộ đếm sai của IP.

### 4.2 Danh mục, sản phẩm

**Category input:** `name` 2–120, `slug`, `description`, `guide`, `position` ≥0 (mặc định 0), `metaTitle`, `metaDescription`, `noindex` (mặc định false), `ogTitle`, `ogDescription`, `ogImageUrl`. Các trường chữ là `optionalText`, `ogImageUrl` là ảnh tuỳ chọn.

| Method, đường dẫn | Output | Ghi chú |
|---|---|---|
| `GET /categories` | Category[] + `_count.products` (mọi sản phẩm) | |
| `GET /categories/:id` | Category | 404 |
| `POST /categories` | `201` Category | |
| `PUT /categories/:id` | Category | đổi slug thì ghi redirect `category` (mục 6.8) |
| `DELETE /categories/:id` | 204 | còn sản phẩm thì 409 `IN_USE` "Danh mục còn N sản phẩm. Chuyển sản phẩm sang danh mục khác trước khi xoá." |

**Product input:**

| Trường | Luật |
|---|---|
| `name` | trim 2–160 |
| `slug` | `slug` |
| `type` | `RETAIL` \| `SUPPLY` \| `CUSTOM`, mặc định RETAIL |
| `summary`, `description`, `usage`, `origin`, `metaTitle`, `metaDescription`, `ogTitle`, `ogDescription` | `optionalText` |
| `specs` | `[{ label, value }]` trim, không rỗng, tối đa 20, mặc định `[]` |
| `priceVnd` | `vnd` |
| `compareAtPriceVnd` | `vnd`, 0 hoặc không gửi thì `null`. Khác null thì phải > `priceVnd`, lỗi ở path `compareAtPriceVnd`: "Giá gốc phải cao hơn giá bán, hoặc để trống." |
| `stock` | 0–100.000 |
| `featured`, `requiresDeposit`, `noindex` | boolean, mặc định false |
| `model3d` | `ROUND_BOX` \| `INCENSE_BOX` \| null |
| `shopeeUrl`, `tiktokUrl` | `optionalUrl` |
| `status` | `DRAFT` (nháp, không hiện) \| `COMING_SOON` (hiện, không đặt được, báo giá trả `COMING_SOON`) \| `ACTIVE` (đang bán) \| `PAUSED` (hiện, không đặt được, báo giá trả `PAUSED`). Mặc định `DRAFT` |
| `ogImageUrl` | ảnh tuỳ chọn |
| `categoryId` | không rỗng |
| `images` | `[{ url: imageUrl, alt: optionalText }]` tối đa 12, `position` theo thứ tự mảng |

| Method, đường dẫn | Input | Output | Ghi chú |
|---|---|---|---|
| `GET /products` | `page`, `limit`, `q?` (tên không phân biệt hoa thường hoặc slug chứa), `status?`, `category?` (id) | Product[] + `category:{name}` + `images` (1 ảnh đầu) + `_count.packRuns`, tồn kho thật, sắp `updatedAt` giảm dần + meta | |
| `GET /products/:id` | | Product + `images[]` + `modelFile: { fileName, size, updatedAt } | null`, tồn kho thật | 404 |
| `POST /products` | Product input | `201` Product | `featured` thì kiểm còn chỗ (mục 6.9). `type=CUSTOM` thì `stock=0`. `stock > 0` thì ghi StockMovement `ADJUST` "Sửa tồn kho ở form sản phẩm" |
| `PUT /products/:id` | Product input | Product | Như trên. Chênh lệch tồn kho ≠ 0 thì ghi `ADJUST` với `unitCostVnd` cũ. Ảnh thay toàn bộ. Đổi slug thì ghi redirect `product` |
| `DELETE /products/:id` | | 204. Trong một transaction: xoá PackRun của sản phẩm, xoá sản phẩm (OrderItem, StockMovement giữ lại, `productId` thành null) | sản phẩm không phải CUSTOM còn `stock ≠ 0` thì 409 `HAS_STOCK` "\"<tên>\" còn N trong kho. Kiểm kho về 0 (ghi hao hụt hoặc tặng) rồi mới xoá." |
| `PATCH /products/:id/featured` | `{ featured }` | `{ id, featured }` | bật thì kiểm còn chỗ |
| `POST /products/:id/adjust` | Adjust input (mục 4.6) | Product | |
| `GET /products/:id/components` | | ProductComponent[] theo `position` | |
| `PUT /products/:id/components` | `{ components: [{ materialId, quantity > 0 }] }` tối đa 20, không trùng nguyên liệu ("Mỗi nguyên liệu chỉ thêm một lần.") | `{ ok: true }` | thay toàn bộ |
| `GET /products/:id/model` | | byte `.glb`, `content-type: model/gltf-binary`, `cache-control: private, no-cache` | 404 "Sản phẩm chưa có file 3D." |
| `PUT /products/:id/model` | byte `model/gltf-binary` hoặc `application/octet-stream` ≤ 15 MB, bắt đầu bằng `glTF`, query `name?` (mặc định `san-pham.glb`) | `{ fileName, size, updatedAt }` | 400 `BAD_MODEL` như file charm |
| `DELETE /products/:id/model` | | 204 | |

### 4.3 Bài viết

**PostCategory input:** như Category nhưng không có `guide`.

**Post input:** `title` 5–160, `slug`, `excerpt`, `content` trim ≥1 ("Bài viết cần có nội dung."), `coverUrl` (ảnh), `coverAlt`, `focusKeyword`, `ogTitle`, `ogDescription`, `ogImageUrl`, `authorName` 2–80, `status`, `publishedAt?` (ISO có múi giờ, hoặc null), `metaTitle`, `metaDescription`, `noindex`, `categoryId`, `featured`, `productIds` (tối đa 3, "Tối đa 3 sản phẩm liên quan.").

`publishedAt` khi lưu: có gửi thì lấy giá trị đó. Không gửi mà `status=PUBLISHED` thì lấy thời điểm lưu, còn lại là `null`.

| Method, đường dẫn | Output | Ghi chú |
|---|---|---|
| `GET /post-categories` | PostCategory[] + `_count.posts` | |
| `GET /post-categories/:id` | PostCategory | 404 |
| `POST /post-categories` | `201` | |
| `PUT /post-categories/:id` | PostCategory | đổi slug thì ghi redirect `postCategory` |
| `DELETE /post-categories/:id` | 204 | còn bài thì 409 `IN_USE` "Chủ đề còn N bài viết. Chuyển bài sang chủ đề khác trước khi xoá." |
| `GET /posts` | `{ id, title, slug, status, featured, publishedAt, updatedAt, noindex, authorName, category:{name} }`[] + meta. Query `q?` (tiêu đề), `status?`, `category?` | |
| `GET /posts/:id` | Post đủ cột + `productIds[]` | 404 |
| `POST /posts` | `201` Post | `featured` thì kiểm còn chỗ |
| `PUT /posts/:id` | Post | thay danh sách sản phẩm. Đổi slug thì ghi redirect `post` |
| `DELETE /posts/:id` | 204 | |
| `PATCH /posts/:id/featured` | `{ id, featured }` | |

### 4.3b Trang tự soạn (quyền `posts`)

**Page input:** `title` 3–160 ("Tiêu đề cần ít nhất 3 ký tự."), `slug` (`slugField`, không nằm trong `RESERVED_PAGE_SLUGS`: "Đường dẫn này website đã dùng. Bạn chọn slug khác."), `summary`, `content` ≥1 ("Trang cần có nội dung."), `format` `TEXT` hoặc `HTML` (mặc định `TEXT`; `HTML` thì lọc trước khi lưu: chỉ giữ thẻ h2, h3, h4, p, br, hr, strong, b, em, i, u, s, sub, sup, mark, blockquote, ol, ul, li, table, caption, thead, tbody, tfoot, tr, th, td, a, div, span; thuộc tính `href`, `title` của a (chỉ http, https, mailto, tel), `start`, `type` của ol, `colspan`, `rowspan`, `scope` của ô bảng, `id` và `class` (chỉ `doc-head`, `doc-sign`, `doc-note`, `text-right`, `text-center`) mọi thẻ; h1 thành h2; lọc xong không còn chữ thì 400 "Trang cần có nội dung."), `status`, `showInFooter` (mặc định false), `position` 0–999, `ctaLabel`, `ctaHref` (`/…`, `https://`, `tel:`, `mailto:` hoặc `#chat`), có cả hai hoặc không có cả hai ("Nút cần có cả chữ và link, hoặc bỏ trống cả hai."), `focusKeyword`, `metaTitle`, `metaDescription`, `noindex`, `ogTitle`, `ogDescription`, `ogImageUrl`.

`RESERVED_PAGE_SLUGS`: api, bai-viet, chinh-sach, chinh-sach-bao-mat, chu-de, countdown, dang-ky, dang-nhap, danh-muc, don-hang, gio-hang, gioi-thieu, nha-cung-cap, san-pham, tai-khoan, thanh-toan, thiet-ke-vong-tay, tra-cuu-don-hang, brand, data, models, van-ban, facebook, zalo.

| Method, đường dẫn | Output |
|---|---|
| `GET /pages` | `[{ id, title, slug, format, status, showInFooter, position, noindex, updatedAt }]` sắp `position`, `title` |
| `GET /pages/:id` | Page |
| `POST /pages` | `201` Page |
| `PUT /pages/:id` | Page. 404 "Không tìm thấy trang.". Đổi slug thì ghi redirect `page` (về `/<slug>`) |
| `DELETE /pages/:id` | 204 |

### 4.4 Trang chủ, ảnh, SEO

| Method, đường dẫn | Input | Output | Ghi chú |
|---|---|---|---|
| `GET /home` | | `{ home, images: [{ id, width, height }] }` | `home` dạng lưu (mục 6.6) |
| `PUT /home` | Home | Home | mọi `imageId` phải có trong SiteImage, sai thì 400 `BAD_IMAGE` "Có ảnh chưa tải lên xong hoặc đã bị xoá. Tải lại ảnh rồi lưu.". Cùng transaction: xoá SiteImage không còn dùng và tạo cách đây hơn 1 giờ |
| `POST /site-images` | byte thô, `content-type` `image/webp` \| `image/png`, ≤ 3.000.000 byte | `201 { id, width, height }` | |
| `POST /media` | byte thô `image/webp` \| `image/png` \| `image/jpeg`, ≤ 8.000.000 byte, query `name?` (cắt 160 ký tự) | `201 { id, mime, width, height, size, path: "/api/media/<id>" }` | |
| `GET /featured` | | `{ products: [{id,name,status}], posts: [{id,title,status}], limit: { products: 4, posts: 3 } }` | |
| `GET /seo-pages` | | `{ pages: [...], privatePages: [...] }` (mục 6.7) | |
| `PUT /seo-pages/:key` | SeoPage input | như `GET /seo-pages` | key lạ thì 404 "Không có trang này trong cài đặt SEO." |

Ảnh tải lên: body rỗng hoặc sai `content-type` thì 400 `BAD_IMAGE`. Kiểu và kích thước đọc từ phần đầu file (mục 6.10), đọc không được thì 400 `BAD_IMAGE`. Câu báo theo từng endpoint, ví dụ "Chưa nhận được ảnh. Ảnh cần là WebP hoặc PNG.", "File không phải ảnh WebP, PNG hoặc JPEG hợp lệ.". Quá dung lượng: xem mục 1.5.

### 4.5 Hạt, ảnh vân

| Method, đường dẫn | Input | Output |
|---|---|---|
| `GET /bead-textures` | | `[{ material, finish, beads, minMm, maxMm, textures: [{ id, version, roughness, brightness, updatedAt }] }]`, gom theo `material` của Bead (`finish` lấy theo nhóm đông hạt nhất), sắp tên theo tiếng Việt. `textures` sắp `createdAt` tăng dần, chưa có thì `[]` |
| `POST /bead-textures/:material` | byte webp/png đúng 1024×1024, ≤ 3 MB, query `roughness?` 0–1 (mặc định 0.5), `brightness?` 0.5–1.5 (mặc định 1) | `201 { id, material, roughness, brightness, updatedAt, version }`. Thêm một ảnh vân cho chất liệu |
| `PUT /bead-textures/:material/:id` | byte webp/png đúng 1024×1024, ≤ 3 MB, query `roughness?`, `brightness?` (cùng khoảng như `POST`, bỏ trống thì giữ giá trị cũ) | `{ id, material, roughness, brightness, updatedAt, version }`. Thay ảnh của ảnh vân đã có (cắt lại hoặc chụp lại), giữ `id` và thứ tự, `version` đổi |
| `PATCH /bead-textures/:material/:id` | `{ roughness?, brightness? }` | `{ id, roughness, brightness, updatedAt, version }` |
| `DELETE /bead-textures/:material/:id` | | 204, không có cũng 204 |

Mỗi chất liệu tối đa 6 ảnh vân: thêm ảnh thứ 7 thì 409 `TOO_MANY_TEXTURES` "Mỗi chất liệu tối đa 6 ảnh vân. Xoá bớt ảnh cũ rồi thêm lại.". Chất liệu không có trong Bead và trong `Material.beadMaterial` thì 404 "Chưa có hạt nào thuộc chất liệu này.". `PUT`, `PATCH` với `id` không thuộc chất liệu thì 404 `NOT_FOUND` "Không tìm thấy ảnh vân này, có thể đã bị xoá.". Sai kích thước thì 400 `BAD_IMAGE_SIZE`.

### 4.6 Kho

**Material input:** `name` 2–120, `kind` (`GENERAL` \| `BEAD` \| `CHARM`, mặc định GENERAL), `group` (`PACKAGING` \| `BEAD` \| `CONE` \| `STICK` \| `PRODUCT` \| `CONSUMABLE`, mặc định PACKAGING), `unit` 1–20, `unitsPerKg?` số nguyên dương, `beadMaterial?` ≤60, `markupPct?` 0–1000, `note`.

- `kind=BEAD` mà không có `beadMaterial` thì lỗi ở path `beadMaterial`: "Chọn loại trầm để dùng ảnh vân.".
- Sau khi kiểm: kind khác GENERAL thì `group=BEAD` và `unitsPerKg=null`. Kind khác BEAD thì `beadMaterial=null`.

**Adjust input:** `{ type: WRITE_OFF | ADJUST, quantity: số nguyên ≠ 0, reason: trim ≥1 }`. `WRITE_OFF` với số dương thì đổi thành số âm. Tồn kho sau điều chỉnh < 0 thì 409 `NOT_ENOUGH_STOCK` "Kho chỉ còn N <đơn vị>.".

| Method, đường dẫn | Output | Ghi chú |
|---|---|---|
| `GET /materials` | Material[] + `_count.components` + `model: { fileName, size, updatedAt } \| null` + `textures` (mảng ảnh vân theo `beadMaterial`, mỗi ảnh `{ id, version, roughness, brightness }`, ảnh cũ nhất trước, không phải hạt thì `[]`), sắp `group`, `name` | |
| `POST /materials` | `201` Material | |
| `PUT /materials/:id` | Material | |
| `DELETE /materials/:id` | 204. Trong một transaction xoá theo ProductComponent, PurchaseLine, BatchWriteOff có nguyên liệu này; StockMovement giữ lại, `materialId` thành null | `stock ≠ 0` thì 409 `HAS_STOCK` "\"<tên>\" còn N <đơn vị> trong kho. Kiểm kho về 0 (ghi hao hụt hoặc tặng) rồi mới xoá."; có trong đợt RECEIVED (dòng hàng hoặc hao hụt) thì 409 `IN_USE` "\"<tên>\" có trong đợt đã nhập kho: <tên các đợt>. Xoá các đợt đó trước." |
| `POST /materials/:id/adjust` | Material | ghi StockMovement với `avgCostVnd` |
| `GET /materials/:id/model` | byte `.glb`, `content-type: model/gltf-binary`, `cache-control: private, no-cache` | 404 "Charm chưa có file 3D." |
| `PUT /materials/:id/model` | `{ fileName, size, updatedAt }` | byte `model/gltf-binary` hoặc `application/octet-stream`, ≤ 15 MB, phải bắt đầu bằng `glTF`. Chỉ charm (400 `NOT_CHARM`). Sai file thì 400 `BAD_MODEL`. Query `name?` mặc định `charm.glb` |
| `DELETE /materials/:id/model` | 204 | |
| `GET /recipes` | sản phẩm có công thức: `{ id, name, type, priceVnd, stock, unitCostVnd, components: [{ quantity, material: { id, name, unit, stock, avgCostVnd, beads: [{priceVnd}] } }], canPack, materialCostVnd, customPriceVnd }` | `canPack = min(floor(stock/quantity))`, `materialCostVnd = Σ quantity × avgCostVnd`, `customPriceVnd` chỉ có ở `CUSTOM` |
| `POST /pack` | `201` PackRun | xem dưới |
| `GET /pack-runs` | 50 PackRun mới nhất + `product:{name}` + `undoneAt` (thời điểm hoàn tác hoặc null) | |
| `POST /pack-runs/:id/undo` | PackRun + `undoneAt` | xem dưới |
| `POST /gifts` | `{ recipient: 1–120 ("Ghi người nhận hoặc dịp tặng."), note?, givenAt?: YYYY-MM-DD (lưu 12:00 giờ VN, mặc định lúc gọi), items: [{ kind: "product" \| "material", id, quantity 1–9999 }] 1–30 ("Thêm ít nhất một món.", trùng món: "Mỗi món chỉ thêm một lần, gộp số lượng lại.") }` → `201` Gift dạng dưới. Một transaction: mỗi món trừ kho có điều kiện `stock ≥ quantity`, ghi StockMovement `GIFT` (`quantity` âm, `unitCostVnd` = `avgCostVnd` nguyên liệu hoặc `unitCostVnd ?? 0` sản phẩm, `giftId`, note "Tặng <recipient>"); `costVnd` = làm tròn Σ số lượng × giá vốn; lưu `staffId`, `staffName` người ghi | không có món: 404 `NOT_FOUND`; sản phẩm CUSTOM: 400 `NO_STOCK_ITEM`; thiếu kho: 409 `NOT_ENOUGH_STOCK` "\"<tên>\" chỉ còn N [đơn vị] trong kho." |
| `GET /gifts` | query `from?`, `to?` (YYYY-MM-DD, lọc `givenAt` theo ngày giờ VN) | `{ data: Gift[] (givenAt giảm dần, tối đa 500), meta: { totalVnd, byMonth: [{ month: "YYYY-MM", costVnd }] } }`. Gift = cột Gift (bỏ quan hệ) + `items: [{ kind, id \| null, name ("Hàng đã xoá" khi mất liên kết), unit \| null, quantity (dương), unitCostVnd, costVnd }]` |
| `DELETE /gifts/:id` | 204. Cộng lại kho từng món, xoá StockMovement của lần tặng rồi xoá Gift | 404 |
| `GET /movements` | StockMovement[] + `material:{name,unit}`, `product:{name}`, `batch:{id,name}` + meta. Query `materialId?`, `productId?`, `type?` | |
| `DELETE /movements/:id` | 204. Chỉ dòng ghi tay: `type` là `ADJUST` hoặc `WRITE_OFF`, không có `orderId`, `batchId`, `packRunId`. Kho cộng lại `-quantity` rồi xoá dòng | có `orderId` thì 409 `SYSTEM_MOVEMENT` "Dòng này do đơn hàng sinh ra. Huỷ hoặc xoá đơn để trả kho."; có `batchId`: "Dòng này do đợt nhập sinh ra. Xoá đợt nhập để trừ lại kho."; có `packRunId`: "Dòng này do lần đóng gói sinh ra, không xoá riêng được."; loại khác: "Chỉ xoá được dòng ghi tay (điều chỉnh, hao hụt)."; có `giftId`: "Dòng này thuộc một lần tặng. Xoá lần tặng ở Kiểm kho > Hàng tặng."; kho sau khi trả ngược âm thì 409 `NOT_ENOUGH_STOCK` |

**Đóng gói** `{ productId, quantity: 1–100.000, note }`, trong một transaction:

1. Không có công thức thì 400 `NO_RECIPE`. Loại `CUSTOM` thì 400 `CUSTOM_NO_PACK`.
2. Với từng nguyên liệu: trừ `quantity × số lượng` chỉ khi tồn đủ. Thiếu thì 409 `NOT_ENOUGH_STOCK` "Không đủ <tên>: cần N <đơn vị>, kho còn M.".
3. Giá vốn một đơn vị = Σ số lượng × `avgCostVnd`.
4. Tạo PackRun và StockMovement: `PACK_CONSUME` cho mỗi nguyên liệu (số âm), `PACK_PRODUCE` cho thành phẩm.
5. Cộng tồn thành phẩm. `unitCostVnd` mới = bình quân gia quyền (mục 6.3), hàng cũ chưa có giá vốn thì lấy giá của lần đóng này.

Giá vốn thành phẩm (PackRun, Product `unitCostVnd`) và giá vốn dòng đơn (OrderItem `unitCostVnd`) làm tròn tới đồng. Giá vốn bình quân nguyên liệu (`avgCostVnd`) giữ số lẻ vì một viên hạt có thể chỉ vài chục đồng.

**Hoàn tác đóng gói**, trong một transaction:

1. Đã có dòng `PACK_PRODUCE` số âm cùng `packRunId` thì 409 `ALREADY_UNDONE` "Lần đóng gói này đã hoàn tác rồi.".
2. Trừ tồn thành phẩm `quantity` chỉ khi tồn đủ. Thiếu thì 409 `NOT_ENOUGH_STOCK` "<tên> chỉ còn N, ít hơn M đã đóng. Dùng Hao hụt hoặc Kiểm kho để chỉnh.".
3. Giá vốn thành phẩm còn lại = round((tồn × giá vốn − quantity × giá lần đóng) / (tồn − quantity)), không âm. Không còn hàng thì giữ giá cũ.
4. Mỗi nguyên liệu đã trừ: cộng lại đúng số đó, `avgCostVnd` bình quân với giá lúc đóng. Ghi `PACK_CONSUME` số dương cho nguyên liệu và `PACK_PRODUCE` số âm cho thành phẩm, cùng `packRunId`, ghi chú "Hoàn tác đóng N <tên>".

### 4.7 Đợt nhập, nhà cung cấp

**Batch input:**

| Trường | Luật |
|---|---|
| `name` | trim 2–120 |
| `supplierId?` | null được |
| `orderedAt?` | `YYYY-MM-DD` hoặc null |
| `status` | `PLANNED` \| `ORDERED` |
| `capitalVnd?` | `vnd` lớn hoặc null |
| `feePct` | 0–100, mặc định 0 |
| `note` | `optionalText` |
| `lines` | `[{ materialId, quantity > 0, totalCostVnd, inputKg?, pricePerKgVnd? }]` tối đa 50 |
| `extras` | `[{ label, amountVnd, allocate (mặc định true), note }]` tối đa 50 |
| `writeOffs` | `[{ materialId, quantity > 0, reason }]` tối đa 50. Nguyên liệu phải có trong `lines` ("Nguyên liệu này không có trong đợt nhập.") và tổng hao hụt không vượt số nhập ("Hao hụt nhiều hơn số lượng nhập.") |
| `plans` | `[{ productId, quantity ≥ 0 }]` tối đa 50. Dòng có `quantity = 0` bỏ đi khi lưu |

`position` của dòng con theo thứ tự mảng. Output đợt nhập luôn kèm `lines`, `extras`, `writeOffs` (theo `position`), `plans`, `supplier: { id, name } | null`.

| Method, đường dẫn | Output | Ghi chú |
|---|---|---|
| `GET /batches` | PurchaseBatch[], sắp `createdAt` giảm dần | |
| `GET /batches/:id` | PurchaseBatch | |
| `POST /batches` | `201` | |
| `PUT /batches/:id` | PurchaseBatch | đã nhập kho thì 409 `LOCKED` "Đợt này đã nhập kho, không sửa được nữa. Điều chỉnh kho ở trang Nguyên liệu.". Thay toàn bộ dòng con |
| `DELETE /batches/:id` | 204. Đợt RECEIVED: trong một transaction, mỗi nguyên liệu trừ lại đúng số đã cộng khi nhập (sau hao hụt), giá vốn bình quân tính ngược `(stock×avg − nhận×giá nhập)/(stock − nhận)` (còn 0 thì giữ), ghi StockMovement `ADJUST` âm, note "Xoá đợt nhập <tên>", rồi đồng bộ giá vòng. StockMovement cũ của đợt giữ lại, `batchId` thành null | kho còn ít hơn số đã nhập thì 409 `NOT_ENOUGH_STOCK` "\"<tên>\" chỉ còn N <đơn vị> trong kho, ít hơn M đã nhập ở đợt này nên không trừ lại được. Kiểm kho rồi thử lại." |
| `POST /batches/:id/receive` | PurchaseBatch | mục 6.11. Đã nhập thì 409 `ALREADY_RECEIVED`, chưa có dòng thì 400 `EMPTY` |

**Supplier input:** `name` 2–120, `phone`, `note`, `code?` (chuẩn hoá như mục 3.8, bỏ trống thì tự tạo 10 ký tự từ `ABCDEFGHJKMNPQRSTUVWXYZ23456789`, phải dài 8–32: "Mã giới thiệu cần ít nhất 8 chữ và số để khó đoán."), `active` (mặc định true). Trùng tên thì 409 `DUPLICATE_NAME` "Đã có nhà cung cấp cùng tên.", trùng mã thì 409 `DUPLICATE_CODE` "Mã giới thiệu này đã dùng cho nhà cung cấp khác.".

| Method, đường dẫn | Output |
|---|---|
| `GET /suppliers` | Supplier[] + `_count.batches`, sắp tên |
| `POST /suppliers` | `201` Supplier |
| `PUT /suppliers/:id` | Supplier |
| `DELETE /suppliers/:id` | 204 (đợt nhập giữ lại, bỏ liên kết). Không có thì 404 "Không tìm thấy nhà cung cấp." |

### 4.8 Đơn hàng

Tab nhanh (`view`):

| view | Điều kiện |
|---|---|
| `todo` | (PENDING và `paymentDueAt` null) hoặc (`refundVnd > 0` và `refundedAt` null) |
| `payment` | PENDING/PREORDER và `paymentDueAt` khác null |
| `preorder` | PREORDER |
| `confirmed` | CONFIRMED |
| `shipping` | SHIPPING |
| `refund` | `refundVnd > 0` và `refundedAt` null |

| Method, đường dẫn | Input | Output |
|---|---|---|
| `GET /orders` | `page`, `limit`, `q?`, `status?`, `channel?`, `view?` | Order[] đủ cột + `_count.items` + meta. `q` tìm trong mã (viết hoa), số điện thoại (bỏ khoảng trắng), tên, `externalCode`, `trackingCode`. View `payment` sắp `paymentDueAt` tăng dần, còn lại `createdAt` giảm dần |
| `GET /orders/counts` | | `{ todo, payment, preorder, confirmed, shipping, refund }` |
| `DELETE /orders/:id` | | 204. Khoá dòng đơn; đơn đang giữ kho thì trả kho như khi huỷ, note "Xoá đơn <mã>"; xoá đơn, OrderItem và OrderEvent xoá theo. StockMovement giữ lại. Không có đơn thì 404 |
| `POST /orders/cleanup` | `{ ids: string[1–500], dryRun? }` hoặc `{ statuses: OrderStatus[≥1] ("Chọn ít nhất một trạng thái."), before: YYYY-MM-DD (đơn có `createdAt` trước 00:00 giờ Việt Nam ngày đó), dryRun? }` | `dryRun: true`: `{ total }`. Không thì xoá tối đa 500 đơn cũ nhất khớp điều kiện, mỗi đơn một transaction như `DELETE /orders/:id`: `{ deleted, failed: [{ code, message }], remaining }` |
| `GET /orders/:id` | | Order đủ cột + `items[]` (+ `product: { slug, requiresDeposit } \| null`) + `events[]` (mới nhất trước) + `amountDue`, `next` (trạng thái chuyển được, trừ CANCELLED), `canCancel` (PREORDER/PENDING/CONFIRMED), `suggestedRefund`, `customerHistory: { [status]: số đơn khác của cùng khách }` |
| `POST /orders/:id/transition` | `{ to, note? ≤500, carrier? ≤80, trackingCode? ≤80 }` | Order |
| `POST /orders/:id/cancel` | `{ reason: 2–300, refundVnd? }` | Order |
| `POST /orders/:id/payment` | `{ amountVnd ≥ 1, note? ≤300 }` | Order |
| `POST /orders/:id/refund` | `{ refundVnd? ≥ 1 }` | Order |
| `POST /orders/:id/notes` | `{ note: 1–500 }` | `201 { ok: true }`, ghi OrderEvent `NOTE` |
| `PATCH /orders/:id` | `{ platformFeeVnd?, shippingCostVnd?, depositVnd?, externalCode?, carrier?, trackingCode?, note? }` | Order. Chỉ ghi trường có gửi. Đổi cọc thì ghi NOTE "Đổi tiền cọc Xđ → Yđ", và nếu `amountDue = 0` thì bỏ `paymentDueAt` |
| `POST /orders/:id/convert` | `{ address: 10–300, shippingVnd? 0–10.000.000, paymentMethod }` | Order |
| `POST /orders` (nhập đơn tay) | xem dưới | `201` Order |

"Khách cùng người" ở `customerHistory`: theo `customerId` nếu đơn có, nếu không thì theo `customerPhone`.

**Chuyển đơn đặt chờ** (`convert`): đơn phải PREORDER (409 `NOT_PREORDER`). Phí giao không gửi thì tính theo cài đặt cửa hàng. Cập nhật `address`, `shippingVnd`, `totalVnd = subtotal + ship`, `paymentMethod` (chuyển khoản thì `depositVnd = 0`). Hồ sơ khách chưa có địa chỉ thì lưu luôn. Sau đó chuyển sang PENDING (mục 6.4). Tất cả trong một transaction.

**Nhập đơn tay:**

| Trường | Luật |
|---|---|
| `channel` | `WEB` \| `SHOPEE` \| `TIKTOK` \| `REFERRAL` \| `OTHER`, mặc định REFERRAL |
| `externalCode`, `note` | `optionalText` |
| `createdAt?` | `day` |
| `customer` | `{ name: 1–80, phone? (rỗng→null), address }` |
| `items` | `[{ productId, quantity: 1–999, unitPriceVnd }]`, 1–50 dòng |
| `shippingVnd`, `shippingCostVnd`, `platformFeeVnd` | `vnd`, mặc định 0 |
| `paymentMethod` | mặc định BANK_TRANSFER |
| `paymentStatus` | mặc định UNPAID |
| `paidAt?` | `day` hoặc null |
| `status` | `CONFIRMED` \| `SHIPPING` \| `COMPLETED`, mặc định COMPLETED |

Sản phẩm không có thì 400 `UNKNOWN_PRODUCT` "Có sản phẩm không còn tồn tại.". Loại SUPPLY thì 400 `NOT_FOR_SALE`. Trong một transaction: upsert khách theo số điện thoại (nếu có), tạo đơn (`code` theo tháng của `createdAt`, `customerPhone` rỗng thì `""`, `address` rỗng thì `""`, `createdById` = nhân viên). `paidAt` không gửi mà `PAID` thì lấy `createdAt` hoặc hiện tại. Trừ kho, ghi `CREATED` với note "Nhập đơn tay".

### 4.9 Khách hàng, tổng quan

| Method, đường dẫn | Input | Output |
|---|---|---|
| `GET /customers` | `page`, `limit`, `q?` (tên hoặc số điện thoại) | Customer đủ cột (không có `passwordHash`) + `_count.orders` + `spentVnd` (tổng `totalVnd` đơn COMPLETED) + `lastOrderAt`, sắp `updatedAt` giảm dần + meta |
| `GET /customers/:id` | | Customer (không có `passwordHash`, `googleSub`) + `orders[]` (+ `_count.items`) mới nhất trước + `hasPassword`, `google` |
| `POST /customers/:id/password` | `{ password: 8–100 }` ("Mật khẩu tạm cần ít nhất 8 ký tự.") | `{ ok: true }`. Đặt mật khẩu tạm khi khách quên, tăng `sessionVersion` (mọi phiên cũ của khách hết hiệu lực) |
| `PUT /customers/:id` | `{ name: 2–120, phone, email (rỗng→null, "Email chưa đúng"), address }` | Customer. Không sửa `marketingConsent` |
| `DELETE /customers/:id` | | 204. Đơn giữ lại, bỏ liên kết |
| `GET /dashboard` | | `{ ordersByStatus: { [status]: n }, lowStock: [{id,name,stock}] (sản phẩm ACTIVE không phải SUPPLY, tồn thật ≤ 3, ít nhất trước, tối đa 8), lowMaterials: [{id,name,stock,unit}] (tồn ≤ 10, tối đa 8), recentOrders: [{id,code,customerName,totalVnd,status,channel,createdAt}] (8 đơn) }` |

### 4.10 Chi phí, báo cáo

**Expense input:** `spentAt` (`day`, "Chọn ngày phát sinh."), `category` 1–60, `amountVnd` 1–2.000.000.000, `note`.

| Method, đường dẫn | Input | Output |
|---|---|---|
| `GET /expenses` | `from?`, `to?` (`month`), `category?` | Expense[] sắp `spentAt` giảm dần, rồi `createdAt` giảm dần. `meta.categories = ["Khấu hao","Mặt bằng","Lương","Quảng cáo","Phí sàn","Vận chuyển","Bao bì ship","Khác"]` |
| `POST /expenses` | Expense input | `201` |
| `PUT /expenses/:id` | Expense input | Expense |
| `DELETE /expenses/:id` | | 204 |
| `GET /reports/profit` | `from`, `to` (`month`, bắt buộc), `categoryId?`, `channel?` | xem dưới |
| `GET /reports/orders.csv` | `from`, `to` (`month`, bắt buộc), `channel?` | `text/csv; charset=utf-8`, `content-disposition: attachment; filename="don-hang-<from>-<to>.csv"`, mở đầu BOM, xuống dòng CRLF. Mọi trạng thái, lọc `createdAt`, cũ nhất trước, mỗi dòng sản phẩm một hàng. Cột: Mã đơn, Ngày đặt (giờ VN `YYYY-MM-DD HH:mm`), Trạng thái (tiếng Việt), Kênh, Mã sàn, Khách, Số điện thoại, Sản phẩm, Số lượng, Đơn giá, Giá vốn (làm tròn), rồi Tiền hàng, Ship thu khách, Tổng đơn, Ship thực trả, Phí sàn, Đã nhận, Hoàn khách, Ngày nhận tiền chỉ ghi ở dòng đầu mỗi đơn |

**Báo cáo lợi nhuận.** Khoảng thời gian từ đầu tháng `from` tới hết tháng `to`, theo giờ Việt Nam.

- Đơn được tính: CONFIRMED, SHIPPING, COMPLETED, lọc theo `createdAt` và `channel` nếu có.
- Lọc theo `categoryId` thì chỉ lấy dòng thuộc danh mục đó. Đơn không còn dòng nào thì bỏ. Không cộng ship và phí sàn.
- Có lọc `categoryId` hoặc `channel` thì `includesSharedCosts=false`, không trừ chi phí phát sinh và chi phí khác của đợt nhập.
- Mỗi tháng (kể cả tháng không có số liệu) có: `orders`, `revenueVnd` (Σ giá × số lượng), `costVnd` (Σ giá vốn × số lượng), `platformFeeVnd`, `shippingVnd`, `shippingCostVnd`, `expensesVnd`, `batchOtherVnd` (PurchaseExtra `allocate=false` theo tháng `receivedAt` của đợt), `collectedVnd` (Σ `totalVnd` đơn không huỷ, theo tháng `paidAt`).
- `grossProfitVnd = revenue − cost`.
- `voidOrders`, `keptVnd`, `lostVnd`: đơn CANCELLED, RETURNED theo `createdAt` (lọc `channel` nếu có; lọc `categoryId` thì bằng 0) có `paidVnd`, `shippingCostVnd` hoặc `platformFeeVnd` > 0. `keptVnd = Σ max(0, paidVnd − refundVnd)` (cọc giữ lại, ship khách chịu khi hoàn), `lostVnd = Σ (shippingCostVnd + platformFeeVnd)`.
- `giftVnd`: Σ `Gift.costVnd` theo tháng `givenAt` (chỉ khi `includesSharedCosts`, nếu không thì 0).
- `netProfitVnd = revenue − cost − platformFee + shipping − shippingCost − expenses − batchOther + kept − lost − gift`. `breakEven` không tính `giftVnd`.
- `breakEven` (`null` khi lọc `categoryId` hoặc `channel`): `fixedCostVnd = expenses + batchOther`, `contributionVnd = revenue − cost − platformFee + shipping − shippingCost` (không tính tiền giữ lại, tiền mất của đơn huỷ, hoàn), `contributionPct` (1 chữ số thập phân, `null` khi chưa có doanh thu), `breakEvenRevenueVnd` (`0` khi không có chi phí cố định; `ceil(fixed / tỉ lệ lãi góp)` khi tỉ lệ > 0; nếu không thì `null`), `revenueGapVnd = max(0, breakEven − revenue)`, `progressPct = revenue / breakEven × 100` (1 chữ số, `100` khi breakEven = 0).
- `pct(a, b)`: `b > 0` thì làm tròn `a/b×100` tới 1 chữ số thập phân, nếu không thì `null`.

Output:

```text
{ from, to, categoryId | null, channel | null, includesSharedCosts,
  total: { ...các trường tháng, grossProfitVnd, netProfitVnd, batchOtherPct, grossMarginPct, breakEven },
  channels: [{ channel, orders, revenueVnd (Σ subtotalVnd), platformFeeVnd }],
  months: [{ month: "YYYY-MM", ...các trường, grossProfitVnd, netProfitVnd, batchOtherPct, breakEven }],
  categories: [{ id | null, name, quantity, revenueVnd, costVnd, grossProfitVnd }]   // doanh thu giảm dần
  topProducts: [{ name, quantity, revenueVnd, costVnd, grossProfitVnd }]             // 10 dòng đầu
  expenses: [{ category, amountVnd }]        // gồm "Đợt nhập: <tên khoản>", số tiền giảm dần
  itemsMissingCost }                          // số dòng đơn có unitCostVnd = 0
```

Dòng không còn sản phẩm: danh mục là "Vòng tự thiết kế" nếu có `design`, nếu không thì "Sản phẩm đã xoá". Sản phẩm gom theo `productId`, vòng tự thiết kế gom chung một dòng "Vòng tự thiết kế".

### 4.11 Hộp thư

Hội thoại dạng danh sách: `{ id, channel, name, phone, status, tags, unreadForStaff, lastMessage, lastMessageAt, assignee: { id, name } | null }`.

| Method, đường dẫn | Input | Output |
|---|---|---|
| `GET /inbox/conversations` | `view` (`all` \| `mine` \| `unassigned` \| `closed`, mặc định all), `q?` | tối đa 100, `lastMessageAt` giảm dần. Khác `closed` thì bỏ CLOSED. `q` tìm tên (không phân biệt hoa thường), số điện thoại (bỏ khoảng trắng) hoặc trùng đúng một tag |
| `GET /inbox/unread` | | `{ unread }` = Σ `unreadForStaff` các hội thoại chưa đóng |
| `GET /inbox/conversations/:id` | | `{ conversation (đủ cột + assignee + customer: { id, name, phone, email, address, marketingConsent, orders: 5 đơn gần nhất {id,code,totalVnd,status,createdAt} }), messages: tối đa 500, cũ nhất trước, + staff:{name} }` |
| `POST /inbox/conversations/:id/messages` | `{ body: 1–2000 }` ("Nhập nội dung trả lời.") | `201` tin. Cập nhật `unreadForCustomer += 1`, `unreadForStaff = 0`, `lastMessage*`, `status=PENDING`, chưa có người phụ trách thì gán người trả lời. Phát `message` |
| `DELETE /inbox/conversations/:id` | | 204. Xoá cuộc trò chuyện, ChatMessage xoá theo. Không phát sự kiện |
| `PATCH /inbox/conversations/:id` | `{ status?, assigneeId? (null được), tags? (≤10, mỗi tag 1–30), note?, name? 1–80, phone?, customerId? (null được) }` | dạng danh sách. Phát `conversation` |
| `POST /inbox/conversations/:id/read` | | dạng danh sách, `unreadForStaff=0`. Phát `conversation` |
| `GET /inbox/stream` | | SSE kênh `inbox` |
| `GET /inbox/staff` | | `[{ id, name }]` nhân viên active, sắp tên |
| `GET /inbox/quick-replies` | | QuickReply[] theo `position` |
| `PUT /inbox/quick-replies` | `{ items: [{ title, body ≤2000 }] ≤50 }` | thay toàn bộ, trả danh sách mới |

### 4.12 Cửa hàng, nhân viên (chỉ OWNER)

| Method, đường dẫn | Input | Output |
|---|---|---|
| `GET /store` | | Store |
| `PUT /store` | Store input (mục 6.5) | Store đã lưu |
| `GET /staff` | | StaffUser[] (không có hash), `permissions` đã chuẩn hoá, sắp `role`, `name` |
| `POST /staff` | `{ email (chữ thường), name ≥2, role, active (mặc định true), permissions?, password ≥8 }` | `201` StaffUser |
| `PUT /staff/:id` | như trên, `password` để trống thì giữ mật khẩu cũ | StaffUser. Sửa chính mình mà khoá hoặc hạ khỏi OWNER thì 409 `SELF_LOCK` |
| `DELETE /staff/:id` | | 204. Xoá chính mình thì 409 `SELF_DELETE` |

---

### 4.13 Excel nhập, xuất

Mỗi mục có route dưới đúng đoạn đường dẫn của mục (quyền theo mục 2.4: GET cần `view`, POST cần `edit`). Các route này đăng ký trước route `/:id` của mục.

| Method, đường dẫn | Output | Lỗi |
|---|---|---|
| `GET /<mục>/export.xlsx` | file `.xlsx` (`content-type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`, `content-disposition: attachment; filename="an-chi-<tên>-<YYYY-MM-DD>.xlsx"`, `cache-control: no-store`), tất cả bản ghi, không lọc | |
| `GET /<mục>/import-template.xlsx` | file cùng cột, không có dòng dữ liệu, `filename="an-chi-<tên>-mau.xlsx"` | |
| `POST /<mục>/import?dryRun=1\|0` | body là byte file (mọi content-type, tối đa 5 MB). `{ total, valid, errors: [{ row, column, message }] (tối đa 200, theo dòng), imported }`. `dryRun=1` chỉ kiểm, `imported = 0`. `dryRun=0`: chạy lại toàn bộ kiểm tra, còn lỗi thì không ghi gì; không lỗi thì tạo mọi bản ghi trong một transaction | mục chỉ xuất: 404; không đọc được file: 400 `BAD_FILE` "Không đọc được file. Chọn file .xlsx tải từ CMS hoặc lưu lại bằng Excel."; quá 2.000 dòng: 400 `TOO_MANY_ROWS`; `dryRun=0` còn lỗi: 409 `IMPORT_INVALID` "File còn N lỗi. Kiểm tra lại rồi nhập."; lỗi nghiệp vụ khi tạo: status, mã của lỗi đó, câu thêm tiền tố "Dòng N: " |

File có sheet "Dữ liệu" (dòng 1 là tiêu đề cột tiếng Việt, cố định khi cuộn; cột liệt kê và Có/Không có ô chọn sẵn) và sheet "Hướng dẫn". Khi nhập: tìm cột theo tiêu đề (không phân biệt hoa thường), thiếu cột bắt buộc thì lỗi dòng 1; cột "Chỉ xuất" bỏ qua; ô trống là không nhập (schema tự lấy mặc định); số nhận `1.200.000`; ngày nhận ô ngày Excel, `dd/mm/yyyy` hoặc `yyyy-mm-dd`; cột liệt kê nhận nhãn tiếng Việt hoặc giá trị gốc. Mỗi bản ghi kiểm bằng đúng schema của route tạo mới, câu lỗi mặc định tiếng Anh của zod đổi sang tiếng Việt. Trùng khoá với dữ liệu đã có hoặc với dòng khác trong file là lỗi.

| Mục (đường dẫn) | Nhập | Khoá trùng | Ghi chú nhập |
|---|---|---|---|
| `products` | có | slug | danh mục theo slug; thông số mỗi dòng "Tên: giá trị"; ảnh mỗi dòng một URL; tạo như `POST /products` (tồn kho ban đầu ghi sổ kho), không đặt nổi bật |
| `categories`, `post-categories`, `pages` | có | slug | như route tạo mới |
| `materials` | có | tên (không phân biệt hoa thường) | tồn kho 0 |
| `suppliers` | có | tên | mã giới thiệu trùng: 409 `DUPLICATE_CODE` |
| `batches` | có | tên đợt | các dòng cùng "Tên đợt" thành một đợt, mỗi dòng một nguyên liệu (theo tên); nhà cung cấp theo tên; chỉ PLANNED, ORDERED |
| `customers` | có | số điện thoại | bắt buộc số điện thoại (thiếu số 0 đầu do Excel thì tự thêm); không tạo mật khẩu |
| `orders` | có | mã đơn | các dòng cùng "Mã đơn" thành một đơn, mỗi dòng một món (sản phẩm theo slug); tạo như `POST /orders` nhập đơn tay (mã đơn mới), chỉ CONFIRMED, SHIPPING, COMPLETED |
| `expenses` | có | ngày + nhóm + số tiền + ghi chú | |
| `posts` | có | slug | chủ đề theo slug, sản phẩm liên quan theo slug; ngày đăng lưu 08:00 giờ VN |
| `inbox/quick-replies` | có | tiêu đề | thêm cuối danh sách, quá 50 câu: 409 `LIMIT` |
| `movements`, `pack-runs`, `gifts`, `inbox`, `staff` | không (chỉ xuất) | | `staff` chỉ OWNER |

## 5. Sự kiện thời gian thực (SSE)

- Header: `content-type: text/event-stream`, `cache-control: no-cache, no-transform`, `connection: keep-alive`, `x-accel-buffering: no`.
- Ngay khi nối gửi `: connected\n\n`. Cứ 25 giây gửi `: ping\n\n`.
- Mỗi sự kiện: `event: <type>\ndata: <JSON cả sự kiện>\n\n`.
- Kênh: `inbox` (CMS) và `conversation:<id>` (khách).

| type | Phát tới | data |
|---|---|---|
| `message` | `inbox` và kênh của hội thoại | `{ type, conversationId, data: { message, conversation } }` |
| `conversation` | `inbox` và kênh của hội thoại | `{ type, conversationId, data: { conversation } }` |
| `order` | chỉ `inbox` | `{ type: "order", data: { id, code, kind: "created" \| "cancelled" \| "expired", customerName, totalVnd } }` |

Hiện chỉ chạy trong bộ nhớ của một tiến trình. Bản mới chạy nhiều tiến trình thì cần Postgres LISTEN/NOTIFY hoặc Redis.

## 6. Luật nghiệp vụ dùng chung

### 6.1 Mã đơn

`AC` + 2 số cuối năm + 2 số tháng (giờ máy chủ) + 6 ký tự ngẫu nhiên an toàn từ `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`. Ví dụ `AC2611K7Q2MX`.

### 6.2 Tiền của đơn

- `amountDue = max(0, (BANK_TRANSFER ? totalVnd : depositVnd) − paidVnd)`.
- `paymentStatus`:
  1. `REFUNDED` nếu có `refundedAt` và `refundVnd > 0`.
  2. Nếu không: `PAID` nếu `totalVnd > 0` và `paidVnd ≥ totalVnd`.
  3. Nếu không: `DEPOSITED` nếu `paidVnd > 0`.
  4. Còn lại `UNPAID`.
- Phí giao: tạm tính 0 thì 0. `freeFromVnd` khác null và tạm tính ≥ `freeFromVnd` thì 0. Còn lại `flatFeeVnd`.
- Tiền cọc: cần `deposit.enabled`, shop có `bank` và tạm tính > 0. Lý do theo thứ tự:
  1. `forCustom` và đơn có vòng tự thiết kế: "đơn có vòng tự thiết kế".
  2. `forPreorder` và là đặt chờ: "đơn đặt chờ trước ngày mở bán", hoặc "đơn có món shop đang chuẩn bị" khi `backorder`.
  3. `forMarked` và có sản phẩm `requiresDeposit`: "đơn có hàng đặt làm".
  4. `minOrderVnd` khác null và tạm tính ≥ `minOrderVnd`: "đơn có giá trị lớn" (khi > 0) hoặc "mọi đơn trả khi nhận hàng" (khi = 0).

  Không có lý do nào thì `null`. Có thì số tiền = `min(tạm tính, ceil(tạm tính × percent / 100 / 1000) × 1000)`.

### 6.3 Tồn kho

- Sản phẩm `RETAIL`: trừ `Product.stock`.
- Sản phẩm `CUSTOM` (vòng xâu sẵn): trừ nguyên liệu theo công thức (`ProductComponent`). Tồn hiển thị = `min(floor(Material.stock / quantity))` qua các thành phần, không có thành phần thì 0. Mọi output sản phẩm cho web và CMS đều dùng tồn này.
- Vòng tự thiết kế: trừ nguyên liệu gắn với từng hạt (`Bead.materialId`), một hạt một đơn vị nhân số vòng. Hạt gồm `design.beads` và hạt chủ, hạt tua trong `design.accentBeads` (`count` hạt mỗi phần) của bản lưu trong đơn; đơn cũ không có `accentBeads` thì chỉ trừ `design.beads`. Hạt chưa gắn nguyên liệu thì 409 `BEAD_NO_STOCK` khi trừ kho thật (đơn thường, chuyển đơn PREORDER sang trạng thái giữ kho). Tạo đơn PREORDER và tính giá vốn thì bỏ qua hạt chưa gắn (giá vốn hạt đó 0).
- Trừ kho có điều kiện (`stock ≥ cần`) để hai đơn cùng lúc không làm kho âm. Thiếu thì 409 `NOT_ENOUGH_STOCK`, với câu "Không đủ <tên>: cần N <đơn vị>, kho còn M." (nguyên liệu) hoặc "\"<tên>\" chỉ còn N." (sản phẩm).
- Mỗi lần trừ hoặc trả ghi StockMovement: `SALE` (số âm) hoặc `RETURN` (số dương), kèm `orderId`, `unitCostVnd` (giá vốn bình quân nguyên liệu hoặc `Product.unitCostVnd`) và note.
- Trả kho khi huỷ, hoàn: cộng lại đúng theo tổng các dòng sổ kho của đơn, không tính lại từ công thức.
- Giá vốn một đơn vị lúc bán: sản phẩm thường = `unitCostVnd` (null là 0); có nguyên liệu = Σ `avgCostVnd × số lượng`.
- Bình quân gia quyền: `total = max(0, tồn) + nhập`; `total > 0` thì `(max(0, tồn) × giá cũ + nhập × giá mới) / total`, nếu không thì lấy giá mới.
- Đơn giữ kho khi trạng thái khác PREORDER, CANCELLED, RETURNED.

### 6.4 Vòng đời đơn

Mọi thao tác dưới đây chạy trong transaction và khoá dòng đơn trước (`SELECT ... FOR UPDATE`). Chi tiết lý do ở `docs/web/plans/order-flow-2026-11.md`.

| Từ | Được chuyển sang |
|---|---|
| PREORDER | PENDING, CONFIRMED, CANCELLED |
| PENDING | CONFIRMED, CANCELLED |
| CONFIRMED | SHIPPING, CANCELLED |
| SHIPPING | COMPLETED, RETURNED |
| COMPLETED | RETURNED |
| CANCELLED | PENDING |
| RETURNED | (không) |

Nhãn: PREORDER "Chờ chuẩn bị", PENDING "Chờ xác nhận", CONFIRMED "Đã xác nhận", SHIPPING "Đang giao", COMPLETED "Đã giao", CANCELLED "Đã huỷ", RETURNED "Hoàn hàng".

**Chuyển trạng thái** (`transition`):

1. `to = CANCELLED` thì 400 `USE_CANCEL` "Huỷ đơn cần lý do, dùng nút Huỷ đơn.".
2. Không có trong bảng thì 409 `BAD_TRANSITION` "Đơn đang \"<nhãn>\", không chuyển sang \"<nhãn>\" được.".
3. Đổi kho: đang giữ kho mà sắp không giữ thì trả kho. Đang không giữ mà sắp giữ thì trừ kho, note "Chốt đơn đặt chờ <mã>" (từ PREORDER) hoặc "Mở lại đơn <mã>". Thiếu thì 409 `NOT_ENOUGH_STOCK` "Không đủ hàng để mở lại đơn." hoặc "Không đủ hàng để chốt đơn.", nối thêm câu thiếu hàng.
4. `to ≠ PENDING` thì `paymentDueAt = null`.
5. SHIPPING: ghi `carrier`, `trackingCode` (không gửi thì giữ giá trị cũ).
6. COMPLETED, COD, chưa thu đủ: `paidVnd = totalVnd`, `paidAt = now`, ghi `PAYMENT` "Tiền thu hộ khi giao".
7. RETURNED và đã thu tiền: `refundVnd = max(0, paidVnd − shippingVnd)`.
8. Từ CANCELLED: xoá `cancelReason`, `cancelledBy`, `refundVnd = 0`, `refundedAt = null`. Còn tiền phải chuyển thì `paymentDueAt = now + holdHours`.
9. Tính lại `paymentStatus`. Ghi `STATUS`, note = "hãng · mã vận đơn" (nếu có), nối bằng ". " với ghi chú.

**Huỷ** (`cancelOrder`):

- Ai được huỷ ở trạng thái nào: khách và hệ thống huỷ PREORDER, PENDING. Nhân viên huỷ PREORDER, PENDING, CONFIRMED.
- Không được thì 409 `CANNOT_CANCEL`. Câu cho khách: "Đơn này đã huỷ." hoặc "Shop đã xác nhận đơn này. Bạn nhắn hoặc gọi shop để huỷ.". Câu cho nhân viên: "Đơn đang \"<nhãn>\", không huỷ được." và thêm " Khách không nhận hàng thì ghi Hoàn hàng." nếu đang SHIPPING.
- Tiền hoàn gợi ý = `max(0, paidVnd − giữ lại)`. Phần giữ lại = `min(depositVnd, paidVnd)` khi đơn CONFIRMED và có hàng làm riêng, còn lại là 0.
- Nhân viên gửi `refundVnd` thì dùng số đó, kẹp trong `[0, paidVnd]`.
- Đơn đang giữ kho thì trả kho.
- Ghi: `status=CANCELLED`, `cancelReason`, `cancelledBy` (`CUSTOMER` \| `STAFF` \| `SYSTEM`), `paymentDueAt=null`, `refundVnd`, `refundedAt=null`, tính lại `paymentStatus`.
- Ghi `STATUS`, `amountVnd` = tiền hoàn (bỏ trống nếu 0), note = lý do + "Cần hoàn Xđ" + "Giữ Yđ tiền cọc". Số tiền viết theo kiểu vi-VN, ví dụ `150.000`.

**Ghi nhận tiền** (`recordPayment`): đơn CANCELLED hoặc RETURNED thì 409 `ORDER_CLOSED`. `paidVnd = min(totalVnd, paidVnd + số tiền)`. Đủ cả đơn thì đặt `paidAt`. `amountDue` về 0 thì bỏ `paymentDueAt`. Ghi `PAYMENT` với số thực cộng thêm.

**Đánh dấu đã hoàn** (`markRefunded`): số tiền = số gửi lên hoặc `refundVnd` đang có. ≤ 0 thì 409 `NO_REFUND`. Đã hoàn thì 409 `ALREADY_REFUNDED`. Ghi `refundedAt`, `paymentStatus=REFUNDED`, sự kiện `REFUND`.

**OrderEvent.actor**: tên nhân viên (không có tên thì email), "Khách" hoặc "Hệ thống". `staffId` chỉ có khi là nhân viên.

### 6.5 Cửa hàng (Setting `store`)

```text
{ name, phone, email, address, openingHours?, shopeeUrl?, tiktokUrl?, facebookUrl?, zaloUrl?, youtubeUrl?,
  shipping: { flatFeeVnd, freeFromVnd | null, eta },
  returnPolicy,
  bank?: { bankName, accountNumber, accountName },
  preorderEnabled?,          // không có thì coi như bật
  launchAt?: ISO | null,     // trước giờ này là đặt chờ. Ngày sai coi như đã mở bán
  countdownRedirect?,
  deposit?: { enabled, percent: 30–50, forCustom, forPreorder, forMarked, minOrderVnd | null },
  paymentHoldHours?: 2–72 }  // mặc định 24
```

- Đọc nới: dạng cọc cũ `{ enabled, percent, scope: "ALL" | "SPECIAL" }` được đổi thành `forCustom=forPreorder=forMarked=true` và `minOrderVnd = 0` (ALL) hoặc `null`.
- Không đọc được thì dùng mặc định: tên "Trầm Hương An Chi", phí giao 30.000, miễn phí từ 1.000.000, "2–4 ngày làm việc", các trường chữ rỗng.
- Ghi chặt:
  - `name` bắt buộc ("Nhập tên cửa hàng").
  - Email rỗng hoặc dạng `\S+@\S+\.\S+`.
  - Link mạng xã hội rỗng hoặc `^https://\S+$` ("Link phải bắt đầu bằng https://").
  - `launchAt` phải đọc được ("Ngày giờ mở bán chưa đúng").
  - `percent` sai thì "Cọc tối thiểu 30%" / "Cọc tối đa 50%" / "Phần trăm cọc là số nguyên".
  - `paymentHoldHours` sai thì "Hạn thanh toán ít nhất 2 giờ" / "Hạn thanh toán tối đa 72 giờ".

### 6.6 Trang chủ (Setting `home`)

Dạng lưu:

```text
{ banner: { eyebrow ≤60, title 1–90, text ≤240, imageId, imageAlt ≤160, primary: Link, secondary: Link | null },
  slides: 1–6 × { eyebrow, title 1–90, text, imageId, imageAlt, cta: Link | null } }
```

- `Link = { label 1–40, href ≤300 }`. `href` bắt đầu `/` (không phải `//`) hoặc `https://` ("Link cần bắt đầu bằng / hoặc https://").
- `imageId` khớp `^[a-z0-9]{10,40}$` hoặc null.
- Lỗi tiêu đề: "Banner cần có tiêu đề." / "Slide cần có tiêu đề.". Lỗi số slide: "Cần ít nhất một slide." / "Tối đa 6 slide.".
- Dạng công khai: bỏ `imageId`, `imageAlt`, thay bằng `image: { id, version (createdAt ms), width, height, alt } | null`.
- Chưa cấu hình thì dùng nội dung mặc định trong `apps/api/src/lib/home.ts`, chép nguyên văn.

### 6.7 SEO trang không có slug (Setting `seo-pages`)

- Các trang: `home` (/), `products` (/san-pham), `posts` (/bai-viet), `bracelet` (/thiet-ke-vong-tay), `about` (/gioi-thieu), `policy` (/chinh-sach).
- Mặc định (tiêu đề, mô tả, `absoluteTitle`) chép nguyên văn từ `apps/api/src/lib/seo-pages.ts`, phải khớp `apps/web/src/lib/page-seo.ts`.
- Input: `metaTitle` ≤120, `metaDescription` ≤300, `noindex` (mặc định false), `ogTitle` ≤120, `ogDescription` ≤300, `ogImageUrl` (ảnh tuỳ chọn).
- Admin trả `pages: [{ key, path, label, absoluteTitle, title, description, metaTitle, metaDescription, noindex, ogTitle, ogDescription, ogImageUrl }]` và `privatePages: [{ path, label }]` (giỏ hàng, thanh toán, đơn hàng, tra cứu, đăng nhập, đăng ký, tài khoản).
- Công khai trả `title = metaTitle ?? mặc định`, `description` tương tự.

### 6.8 Redirect khi đổi slug (Setting `redirects`)

- Tiền tố: product `/san-pham/`, category `/danh-muc/`, post `/bai-viet/`, postCategory `/chu-de/`.
- Khi đổi slug từ A sang B (A ≠ B):
  1. Mọi mục đang trỏ tới A chuyển sang trỏ tới B, để luôn chỉ một bước.
  2. Xoá mục có khoá B.
  3. Thêm A → B.

### 6.9 Nổi bật trang chủ

Tối đa 4 sản phẩm, 3 bài viết `featured=true` (không đếm chính mục đang sửa). Đầy thì 409 `FEATURED_FULL` "Trang chủ đã đủ N sản phẩm nổi bật. Bỏ nổi bật một sản phẩm khác trước." (bài viết đổi chữ "sản phẩm" thành "bài viết").

### 6.10 Đọc kích thước ảnh

Không dùng thư viện xử lý ảnh, chỉ đọc phần đầu file:

- WebP: `RIFF....WEBP`, rồi theo chunk:
  - `VP8X`: width = 1 + uint24LE tại byte 24, height = 1 + uint24LE tại byte 27.
  - `VP8 `: uint16LE tại byte 26 và 28, lấy 14 bit thấp.
  - `VP8L`: lấy uint32LE tại byte 21. Width = 1 + 14 bit thấp, height = 1 + 14 bit tiếp theo.
- PNG: chữ ký `0x89504E47`, width và height là uint32BE tại byte 16 và 20.
- JPEG: bắt đầu `FF D8`. Duyệt marker theo độ dài, tìm SOF (`C0`–`CF`, trừ `C4`, `C8`, `CC`). Height là uint16BE tại byte +5, width là uint16BE tại byte +7.

### 6.11 Nhập kho một đợt

Trong một transaction:

1. Chi phí chia: Σ `extras` có `allocate=true`.
2. Với mỗi dòng: tỉ lệ = thành tiền dòng / tổng tiền hàng. Tổng tiền hàng = 0 thì chia đều theo số dòng. Gom theo nguyên liệu: `quantityIn`, `costVnd += thành tiền + chi phí chia × tỉ lệ`.
3. `received = max(0, quantityIn − hao hụt)`. `unitCostVnd = costVnd / received`, `received = 0` thì 0. (Công thức có bản sao ở `apps/cms/src/lib/batch.ts`.)
4. Mỗi nguyên liệu:
   - Cộng `received` vào tồn, `avgCostVnd` = bình quân gia quyền.
   - Có `markupPct` thì giá hạt = `ceil(avgCostVnd × (1 + markup/100) / 1000) × 1000` (giá vốn ≤ 0 thì 0). Giá > 0 thì cập nhật mọi Bead của nguyên liệu: `priceVnd`, `active=true`.
   - Ghi `PURCHASE` với `quantityIn`.
5. Mỗi hao hụt ghi `WRITE_OFF` (số âm), note "<lý do> (khi nhận <tên đợt>)".
6. Tính lại giá mọi sản phẩm `CUSTOM`: `feeVnd` + Σ giá hạt × số lượng. Thành phần không có hạt thì bỏ qua. Có hạt giá ≤ 0 thì cả giá là 0. Chỉ ghi khi giá đổi.
7. `status=RECEIVED`, `receivedAt=now`.

## 7. Việc nền

Chạy lần đầu 10 giây sau khi khởi động, sau đó cứ 5 phút một lần. Mỗi lần:

1. Lấy tối đa 100 đơn PENDING/PREORDER có `paymentDueAt < now`.
2. Với từng đơn, trong transaction riêng:
   - `amountDue = 0` thì chỉ bỏ `paymentDueAt`.
   - Nếu không thì huỷ với actor hệ thống, lý do "Quá hạn thanh toán".
3. Lỗi ở một đơn không chặn các đơn khác.
4. Mỗi đơn bị huỷ phát sự kiện `order` kiểu `expired`.

**Xoá lịch sử chat:** chạy lần đầu 60 giây sau khi khởi động, sau đó mỗi 24 giờ. Xoá mọi ChatMessage có `createdAt` cũ hơn 365 ngày, rồi xoá Conversation có `lastMessageAt` cũ hơn 365 ngày và không còn tin nào. Lỗi chỉ ghi log.

**Báo web xoá cache:** sau mỗi request ghi thành công dưới `/admin` (xem mục 4), chờ 1 giây (lần ghi mới trong lúc chờ thì đếm lại), rồi `POST ${WEB_URL}/api/revalidate` với header `x-revalidate-secret: <REVALIDATE_SECRET>`, timeout 5 giây, không chờ kết quả, lỗi chỉ ghi log. Web trả 404 khi sai mã. Thiếu `WEB_URL` hoặc `REVALIDATE_SECRET` thì bỏ qua.

Chạy nhiều tiến trình thì cần khoá (advisory lock) để không chạy trùng.

## 8. Script ngoài HTTP

- `prisma/seed.ts` nạp `prisma/sample-data.json` (danh mục, nguyên liệu, sản phẩm, chủ đề, bài viết, nhà cung cấp, đợt nhập, ảnh) và ảnh trong `prisma/sample-media/`, chạy lại nhiều lần được. Ảnh MediaImage giữ nguyên id. Không đụng tới Bead, BeadTexture, SiteImage, trừ `beadLinks` (`[{ bead: slug, material: tên }]`, gắn `Bead.materialId`). Setting chỉ đổi qua `settingsPatch` (`{ key: { trường: giá trị } }`, gộp nông vào giá trị đang có, VD `store.launchAt = null` tắt chờ mở bán, `home` thay banner và slide). Sản phẩm có `previousSlug`: có sản phẩm mang slug cũ mà chưa có slug mới thì đổi slug và ghi redirect `product`. Sau cùng tính lại giá vòng xâu sẵn (`syncCustomPrices`). Cờ `--reset` xoá sổ kho, đóng gói, đợt nhập, nhà cung cấp, đơn, chi phí, bài viết, chủ đề, sản phẩm, danh mục, MediaImage, hội thoại, khách, đưa tồn kho và giá vốn nguyên liệu về 0, rồi nạp lại (giữ nhân viên). Cờ `--initial` chỉ nạp khi chưa có nguyên liệu, sản phẩm. Cờ `--products` (`db:seed:products`, `update.sh` với `SEED_PRODUCTS=1`) chỉ nạp MediaImage mà danh mục, sản phẩm dùng, danh mục, nguyên liệu, `beadLinks`, sản phẩm rồi `syncCustomPrices`; bỏ qua trang HTML, `settingsPatch`, bài viết, nhà cung cấp, đợt nhập; không đi cùng `--reset`. `removedCategories` (`[slug]`) xoá danh mục còn 0 sản phẩm, còn sản phẩm thì giữ và in cảnh báo. Đợt nhập `RECEIVED` được nhập kho bằng cùng luật mục 6.11. Mã cổng nhà cung cấp tạo mới. Mỗi lần chạy (kể cả khi `--initial` bỏ qua phần còn lại) gọi `seedHtmlPages` trước.
- `prisma/seed-beads.ts` (`npm run db:seed:beads`, `update.sh` với `SEED_BEADS=1`): đưa hạt trang thiết kế vòng về bảng trong file (12/2026: trầm tốc 6, 8, 10 mm giá 15.000, 35.000, 55.000; tồn 280, 100, 50; giá vốn 10.000, 23.000, 35.000). Mỗi hạt: upsert theo slug `tram-toc-<cỡ>mm` (active, giá, `position`), gắn nguyên liệu (hạt đã gắn thì giữ, chưa thì tìm theo tên, không có thì tạo nhóm và loại `BEAD`, đơn vị `hạt`); nguyên liệu đặt `avgCostVnd` theo bảng, tồn kho lệch bảng thì ghi `StockMovement` `ADJUST` phần chênh (`unitCostVnd` = giá vốn) và cộng đúng phần đó. Hạt khác đang active thì `active=false`. Không đụng sản phẩm, đợt nhập, đơn; chỉ in cảnh báo khi giá vòng xâu sẵn lệch giá hạt mới hoặc có đợt nhập chưa nhập kho chứa nguyên liệu của hạt. Chạy lại nhiều lần được.
- `prisma/seed-pages.ts` (`npm run db:seed:pages`, `scripts/update.sh` chạy sau migration): tạo trang `format = HTML`, `PUBLISHED`, `showInFooter` từ `prisma/seed-pages/<slug>.html` (`quy-dinh-cong-tac-vien` index, `hop-dong-cong-tac-vien`, `quyet-dinh-cong-tac-vien` noindex). Chỉ tạo slug chưa có, không ghi đè bản đã sửa.
- `prisma/export-seed.ts` làm ngược lại: đọc database (`DATABASE_URL`), ghi đè `sample-data.json` và `sample-media/`. Chỉ xuất sản phẩm, bài viết, đợt nhập và danh mục, nguyên liệu, nhà cung cấp, chủ đề, MediaImage mà chúng dùng (id ảnh lấy từ link `/api/media/<id>` trong ảnh sản phẩm, ảnh bìa, ảnh OG, nội dung). Không xuất dữ liệu phát sinh, cấu hình, hạt, mã cổng nhà cung cấp, tồn kho. `scripts/pull-seed.sh` (`npm run db:pull-seed`) chạy file này trên bản sao database production.
- Migration: giữ thư mục `prisma/migrations`. Bản mới có thể tiếp tục chạy `prisma migrate deploy` hoặc chuyển sang công cụ khác, nhưng không được đổi schema đang có.

## 9. Cách kiểm bản viết lại

1. Dựng bộ test gọi HTTP vào API hiện tại, lưu input và output cho từng endpoint ở trên, gồm cả các ca lỗi trong bảng.
2. Chạy cùng bộ test vào bản mới trên cùng database đã seed. So sánh status, body và header của endpoint ảnh, SSE. Bỏ qua giá trị luôn khác nhau như id, thời gian, mã đơn ngẫu nhiên.
3. Token và mật khẩu: token do bản cũ cấp phải dùng được ở bản mới và ngược lại. Hash mật khẩu cũ phải đăng nhập được.
4. Kiểm tranh chấp: hai đơn cùng lúc mua món cuối, hai request cùng `idempotencyKey`. Không được âm kho, không được tạo hai đơn.

---

## Nhật ký thay đổi

Mỗi dòng: ngày, phần đổi, input/output thay đổi thế nào. Mới nhất ở trên.

| Ngày | Phần | Thay đổi |
|---|---|---|
| 2026-12-17 | 4.5 | Thêm `PUT /admin/bead-textures/:material/:id`: thay ảnh của một ảnh vân (byte webp/png 1024×1024, query `roughness?`, `brightness?`), giữ `id` và thứ tự, 404 `NOT_FOUND` nếu không thuộc chất liệu, lỗi ảnh như `POST` |
| 2026-12-17 | 3.3, 3.4, 4.5, 4.6 | Nhiều ảnh vân mỗi chất liệu (tối đa 6, 409 `TOO_MANY_TEXTURES`). `GET /bracelet` đổi `texture` thành mảng `textures` (bỏ `thumb`); `GET /admin/bead-textures` và `GET /admin/materials` đổi `texture` thành `textures`. Thay `PUT /admin/bead-textures/:material` bằng `POST` (thêm ảnh, 201); `PATCH`, `DELETE` đổi sang `/admin/bead-textures/:material/:id`. Bỏ `PUT /admin/bead-textures/:material/thumb`, `GET /bead-textures/:id/thumb` (web tự dựng ảnh hạt). Schema: `BeadTexture.material` hết unique, thêm index `(material, createdAt)`, bỏ cột `thumb`, `thumbMime` |
| 2026-12-16 | 3.4, 3.5, 6.3, 8 Script | `rules.wristCm.min` 15 → 8, input `design.wristCm` nhận 8–25. `rules.mala.accentBeads` đổi từ số `7` sang mảng `[{ name, sizeMm, count }]` (1 hạt chủ 8 mm, 6 hạt tua 6 mm): giá hạt chủ và tua theo cỡ, cùng loại trầm với hạt chính, thay cho 7 × giá hạt chính. Báo giá thêm `design.accentBeads`; tồn kho dòng vòng và trừ kho khi đặt, chốt đơn tính cả hạt chủ, hạt tua (trước chỉ trừ hạt trên vòng). Thêm `rules.mala.recommendedSizeMm` (6): cỡ hạt khuyên dùng cho chuỗi, web dùng để gợi ý, API không kiểm. Thêm `prisma/seed-beads.ts` (`db:seed:beads`, `update.sh SEED_BEADS=1`) |
| 2026-12-13 | 4.13 | Excel nhập, xuất cho mọi mục: `GET /<mục>/export.xlsx`, `GET /<mục>/import-template.xlsx`, `POST /<mục>/import?dryRun=1\|0` (mã lỗi `BAD_FILE`, `TOO_MANY_ROWS`, `IMPORT_INVALID`, `DUPLICATE_CODE`, `LIMIT`). Thư viện mới `exceljs` |
| 2026-12-13 | 2.4, 4.6, 4.10 | Hàng tặng: `POST`, `GET /gifts`, `DELETE /gifts/:id` (đoạn `gifts` thuộc mục `inventory`). Báo cáo lợi nhuận thêm `giftVnd` mỗi tháng và trừ vào `netProfitVnd`. `DELETE /movements/:id` từ chối dòng có `giftId` (409 `SYSTEM_MOVEMENT` "Dòng này thuộc một lần tặng. Xoá lần tặng ở Kiểm kho > Hàng tặng."). Schema: enum `MovementType` thêm `GIFT`; bảng mới `Gift` (`recipient`, `note`, `givenAt`, `costVnd`, `staffId`, `staffName`); `StockMovement.giftId` (null được, xoá Gift thì null) |
| 2026-12-13 | 2.4, 4.2, 4.6, 4.7, 4.8, 4.11 | Mức quyền mới `delete` (DELETE và `/cleanup` cần mức này; OWNER có sẵn; nhân viên cũ giữ nguyên mức, nên mất quyền xoá tới khi chủ shop cấp). Endpoint mới: `DELETE /orders/:id`, `POST /orders/cleanup`, `DELETE /movements/:id`, `DELETE /inbox/conversations/:id`. Đổi luật: `DELETE /products/:id` không còn chặn khi có PackRun (xoá theo), chặn khi còn tồn kho (`HAS_STOCK`); `DELETE /materials/:id` xoá theo công thức và dòng đợt nháp, chặn khi còn tồn kho hoặc có trong đợt đã nhập; `DELETE /batches/:id` xoá được đợt đã nhập kho (trừ lại kho) |
| 2026-12-13 | 1.2, 4, 7 | Web có `POST /api/revalidate` (header `x-revalidate-secret`). Sau mỗi request ghi thành công dưới `/admin` (không phải GET, HEAD, status < 400), API gộp trong 1 giây rồi gọi `${WEB_URL}/api/revalidate`, không chờ. Biến môi trường mới, không bắt buộc: `WEB_URL`, `REVALIDATE_SECRET` (thiếu một trong hai thì tắt) |
| 2026-12-13 | 3.1, 3.2, 3.5, 4.2, 4.9 | `Product.status` đổi sang enum `ProductStatus`: `DRAFT`, `COMING_SOON`, `ACTIVE`, `PAUSED` (thay `PUBLISHED`, `ARCHIVED`; bỏ cột `comingSoon` vừa thêm). Endpoint công khai hiện `COMING_SOON`, `ACTIVE`, `PAUSED`; báo giá trả lỗi dòng `COMING_SOON` hoặc `PAUSED`. Lọc `status` ở `GET /admin/products` theo giá trị mới. Schema: enum mới `ProductStatus`, `Product.status` đổi kiểu (PUBLISHED → ACTIVE, PUBLISHED có comingSoon → COMING_SOON, còn lại → DRAFT), mặc định `DRAFT`, xoá cột `Product.comingSoon` |
| 2026-12-13 | 3.5, 4.3, 3.6 | Sản phẩm thêm `comingSoon` (đã thay bằng `ProductStatus` ở dòng trên). Báo giá thêm lỗi dòng `COMING_SOON`. `PRIVACY_VERSION` lên `2026-12-13` (Chính sách mua hàng thêm giao hàng theo loại hàng, đổi trả, bảo hành): mọi khách được hỏi lại ở lần đăng nhập hoặc đặt hàng sau. Tên cửa hàng mặc định đổi thành "Trầm Hương An Chi". Schema: cột mới `Product.comingSoon` (boolean, mặc định false) |
| 2026-12-13 | 4.3b | `RESERVED_PAGE_SLUGS` thêm `facebook`, `zalo` (link ngắn của web chuyển sang Facebook, Zalo) |
| 2026-12-03 | 8 Script | Seed thêm cờ `--products` (`db:seed:products`, `update.sh SEED_PRODUCTS=1`) chỉ nạp danh mục, nguyên liệu, sản phẩm; `sample-data.json` thêm `removedCategories`. Banner trang chủ mặc định bỏ "trầm miếng" |
| 2026-12-01 | 4.3b | `RESERVED_PAGE_SLUGS` thêm `van-ban` (thư mục file mẫu tải về của web) |
| 2026-12-01 | 3.1 | `GET /products/:slug` chỉ trả bài liên quan đã tới ngày đăng trong `posts[]`. |
| 2026-12-01 | 4.3b, 3 (`/pages/:slug`), 8 Script | Trang tự soạn thêm `format` (`TEXT` hoặc `HTML`, mặc định `TEXT`) ở input, output admin và công khai; `HTML` lọc thẻ khi lưu và khi trả. Thêm `prisma/seed-pages.ts` (`db:seed:pages`, gọi trong `seed.ts` và `scripts/update.sh`) tạo ba văn bản cộng tác viên. Schema: enum mới `PageFormat`, cột `Page.format` |
| 2026-11-30 | 3.6 | Đồng ý Chính sách mua hàng và Chính sách bảo mật bắt buộc khi đăng nhập: `POST /account/login` và `POST /account/google` thêm `acceptPrivacy: true` bắt buộc (thiếu thì 400 `INVALID`), ghi đồng ý nguồn mới `login` hoặc `google` khi tài khoản chưa đồng ý bản hiện hành. Câu lỗi `acceptPrivacy` của `POST /register` đổi thành "Bạn tích ô đồng ý Chính sách mua hàng và Chính sách bảo mật để tiếp tục.". `PRIVACY_VERSION` lên `2026-11-30`: mọi khách được hỏi lại ở lần đăng nhập hoặc đặt hàng sau |
| 2026-11-30 | 3.5, 6.2, 6.3, 8 | Hết hàng không chặn đặt hàng: báo giá thêm `backorder`, `preorder` cũng true khi có món hết hoặc thiếu hàng sau giờ mở bán, đơn thành PREORDER chưa trừ kho. Lý do cọc mới "đơn có món shop đang chuẩn bị". `BEAD_NO_STOCK` chỉ còn khi trừ kho thật. Seed thêm `previousSlug`, `beadLinks`, `settingsPatch`; export giữ `beadLinks`, `settingsPatch` |
| 2026-11-30 | 1.2, 1.7, 2.1, 2.4, 2.5, 3.1, 3.2b, 3.5, 3.6, 4.2, 4.3b, 4.9, 4.10 | Gộp nhánh `feat/hoan-thien-goal`: `POST /orders` bắt buộc đăng nhập (401 `LOGIN_REQUIRED`) và đồng ý chính sách bảo mật (400 `PRIVACY_REQUIRED`, `acceptPrivacy`). Token khách mang `ver` = `sessionVersion`. Đăng nhập Google (`GET/POST /account/google`, biến `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`). `POST /account/password` thay bản 29/11: `currentPassword` tuỳ chọn khi chưa có mật khẩu, trả token mới, lỗi `BAD_CURRENT_PASSWORD`. `/account/me` thêm `hasPassword`, `google`, `privacyConsent`; `PATCH /me` nhận `phone` (409 `PHONE_TAKEN`). Trang tự soạn `GET /pages`, `/pages/:slug`, quản trị `/admin/pages`. File 3D sản phẩm `GET /products/:slug/model`, `GET/PUT/DELETE /admin/products/:id/model`. `/admin/customers/:id` trả `hasPassword`, `google` thay `hasAccount`; `POST /admin/customers/:id/password` thay `reset-password`. Báo cáo lợi nhuận thêm `breakEven`. Schema: `Customer.phone` thành nullable, thêm `googleSub` (unique), `privacyConsentAt`, `privacyVersion`, `privacyConsentSource`, `sessionVersion`; bảng mới `ProductModel`, `Page` |
| 2026-11-29 | 8 Script | File seed chép sản phẩm, bài viết, đợt nhập từ production: `sample-data.json` thêm `media`, `suppliers`, đủ trường sản phẩm, bài viết, đợt nhập, bỏ `store`, `beads`; ảnh ở `sample-media/`. Thêm `prisma/export-seed.ts`, `scripts/pull-seed.sh`. Seed không còn tạo cấu hình cửa hàng, hạt |
| 2026-11-29 | 1.2, 3.5, 4.6, 4.9, 4.10 | Thêm biến `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `CMS_URL`: đơn web mới gửi tin Telegram. `POST /pack-runs/:id/undo` (409 `ALREADY_UNDONE`, `NOT_ENOUGH_STOCK`), `GET /pack-runs` thêm `undoneAt`. Giá vốn thành phẩm và dòng đơn làm tròn tới đồng. `GET /customers/:id` thêm `hasAccount`, thêm `POST /customers/:id/reset-password` (409 `NO_ACCOUNT`). Báo cáo lợi nhuận thêm `voidOrders`, `keptVnd`, `lostVnd` và trừ, cộng vào `netProfitVnd`. Thêm `GET /reports/orders.csv`. Thêm `POST /account/password` `{ currentPassword, newPassword: 8–100 }` → `{ ok: true }`, sai mật khẩu đang dùng thì 400 `BAD_PASSWORD` "Mật khẩu đang dùng chưa đúng." và đếm chung giới hạn đăng nhập khách. `POST /orders/lookup` có giới hạn 10 lần không khớp mỗi IP trong 15 phút |
| 2026-11-28 | 3.7 Chat, 7 Việc nền | `GET /chat/conversation` trả 200 tin mới nhất trong 365 ngày (trước: 200 tin cũ nhất), thêm `conversation.unanswered`, `conversation.unansweredMax`. Gửi tin khi đã có 10 tin khách liên tiếp chưa được trả lời: `429 CHAT_WAIT_REPLY`. Việc nền mỗi ngày xoá tin, hội thoại chat quá 365 ngày |
| 2026-11-28 | Toàn bộ | Bản đầu, ghi lại API ở commit `9747814` |
