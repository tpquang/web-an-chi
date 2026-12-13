---
name: anchi-motion
description: Bộ quy tắc chuyển động cố định của An Chi (web và CMS) gồm thang thời lượng --d-*, đường cong --ease-*, bảng thời gian cho từng thành phần (hover, nút, công tắc, checkbox, menu, Select, tooltip, tab, accordion, modal, toast, drawer, giỏ trượt, sheet, chuyển bước, đổi ảnh), tốc độ cuộn sang khối kế tiếp, hiện dần khi cuộn, cảnh 3D, không dùng parallax, giảm chuyển động. Dùng khi thêm hoặc sửa bất kỳ transition, animation, keyframes, cuộn bằng code, hiệu ứng 3D, kể cả khi người dùng chỉ nói "cho mượt hơn", "thêm hiệu ứng", "chậm lại", "nhanh quá", "giật".
---

# An Chi Motion

Chuyển động nhẹ nhàng, tinh tế: vào êm, dừng mềm, không nảy, không giật. Khách mua trầm có nhiều người lớn tuổi, chuyển động phải giúp hiểu chuyện gì vừa xảy ra chứ không để trình diễn.

Mọi con số nằm ở `design/tokens.css` (khối "Chuyển động"). Component chỉ gọi token: `duration-(--d-base) ease-(--ease-out)` trong Tailwind, `var(--d-base)` trong CSS, `tokenMs("--d-scroll", 900)` trong JS (`apps/web/src/lib/motion.ts`). Không viết số ms, `duration-300`, `ease-in-out` của Tailwind hay `cubic-bezier(...)` ở nơi khác. Đổi nhịp toàn site chỉ sửa một file.

Class `transition-*` không ghi thời lượng tự dùng `--d-base` và `--ease-out` (nối ở `design/tailwind-theme.css`), không phải 150ms mặc định của Tailwind.

## 1. Nguyên tắc

1. **Vào êm, đuôi dài.** Phản hồi ngay ở đầu, chậm dần khi tới đích. Không dừng khựng.
2. **Ra nhanh hơn vào.** Lúc ra khoảng 70% lúc vào: khách đã quyết đóng thì không bắt chờ.
3. **Vật lớn đi lâu hơn vật nhỏ, đi xa lâu hơn đi gần.** Nút 160ms, drawer 440ms, cuộn khối 900ms.
4. **Đúng đường đi.** Đi ra theo đường đi vào. Sheet lên từ đáy thì xuống về đáy.
5. **Ngắt được.** Đang mở mà bấm đóng thì quay lại từ vị trí hiện tại. Phần tử mở đóng dùng `transition`, không dùng `@keyframes`. Cuộn bằng code dừng ngay khi khách chạm, bấm hoặc cuộn.
6. **Không nảy, không vượt đích, không lắc.** Trái với nét trang nhã.
7. **Chỉ animate `transform` và `opacity`** (và màu khi hover). Không animate `width`, `height`, `top`, `left`, `margin`.
8. **Một lần một điểm nhấn.** Không để ba thứ cùng chuyển động mạnh trong một khung.

## 2. Thang thời lượng

| Token | Giá trị | Dùng cho |
|---|---|---|
| `--d-fast` | 160ms | Hover, nhấn nút, focus, đổi màu, lúc ra của tooltip và menu nhỏ |
| `--d-base` | 240ms | Menu, Select, tooltip, tab, công tắc, checkbox, radio, mũi tên xoay, lúc ra của modal |
| `--d-modal` | 320ms | Modal, toast, accordion |
| `--d-slow` | 300ms | Lúc ra của drawer, giỏ trượt, sheet |
| `--d-page` | 440ms | Drawer, giỏ trượt, chuyển bước đặt hàng |
| `--d-sheet` | 480ms | Bottom sheet |
| `--d-scene` | 640ms | Ảnh lớn đổi nhau (slide giới thiệu), cảnh 3D hiện lên sau khi tải |
| `--d-scroll` | 900ms | Cuộn sang khối kế tiếp |
| `--d-scroll-step` | 160ms | Cộng thêm cho mỗi màn hình xa hơn (bấm chấm điều hướng nhảy nhiều khối) |
| `--d-scroll-max` | 1400ms | Trần thời gian cuộn |

Trần: thành phần giao diện 480ms; cảnh lớn 640ms; cuộn 1400ms. Vượt trần phải ghi lý do trong `docs/<app>/design/ui.md`. Spinner và skeleton theo `anchi-ui-ux/references/loading.md`.

## 3. Đường cong

| Token | Giá trị | Dùng cho |
|---|---|---|
| `--ease-out` | `cubic-bezier(.25, 1, .5, 1)` (quart) | Fade, hover, đổi màu, mặc định |
| `--ease-ios` | `cubic-bezier(.22, 1, .36, 1)` (quint) | Phần tử đi vào, slide: vào nhanh, đuôi dài êm |
| `--ease-exit` | `cubic-bezier(.32, 0, .67, 0)` (cubic) | Phần tử đi ra khỏi màn hình |
| `--ease-in-out` | `cubic-bezier(.65, 0, .35, 1)` (cubic) | Vật dời chỗ mà điểm đầu, điểm cuối đều thấy: núm công tắc, cuộn khối, mũi tên xoay |
| `linear` | | Chỉ spinner, skeleton, animation gắn với vị trí cuộn |

## 4. Bảng thành phần

| Thành phần | Vào | Thời gian, đường cong vào | Ra | Thời gian, đường cong ra |
|---|---|---|---|---|
| Nút, link khi hover | Đổi nền hoặc màu chữ | `--d-fast`, `--ease-out` | Về như cũ | `--d-fast` |
| Nút khi nhấn | `scale(.98)` hoặc đổi nền | `--d-fast` | Về như cũ | `--d-fast` |
| Viền focus ô nhập | Bóng 3px `--wood-soft` | `--d-fast` | Tắt | `--d-fast` |
| Công tắc | Núm trượt, rãnh đổi màu | `--d-base`, `--ease-in-out` (núm), `--ease-out` (màu) | Như vào | `--d-base` |
| Checkbox, radio, nút chọn dạng phân đoạn | Đổi nền, dấu tích fade | `--d-base`, `--ease-out` | Như vào | `--d-fast` |
| Thẻ sản phẩm khi hover | Ảnh `scale(1.02)`, đổi viền | `--d-base`, `--ease-out` | Về như cũ | `--d-fast` |
| Tooltip | Fade | `--d-base`, `--ease-out` | Fade | `--d-fast` |
| Dropdown, Select, DatePicker, menu "Sản phẩm" | Fade, `translateY(-4px)→0` | `--d-base`, `--ease-ios` | Fade | `--d-fast`, `--ease-exit` |
| Mũi tên mở, đóng | Xoay 180° | `--d-base`, `--ease-in-out` | Xoay về | `--d-base` |
| Gạch chân link menu chính | `scale-x` từ trái | `--d-base`, `--ease-ios` | Thu về | `--d-base` |
| Đổi tab, đổi ảnh sản phẩm | Fade | `--d-base`, `--ease-out` | Không có | |
| Dữ liệu về thay skeleton | Fade | `--d-base`, `--ease-out` | Không có | |
| Accordion | Mũi tên xoay, nội dung fade | `--d-modal`, `--ease-ios` | Như vào | `--d-base` |
| Modal giữa màn hình | Fade, `scale(.96)→1` | `--d-modal`, `--ease-ios` | Fade | `--d-base`, `--ease-exit` |
| Lớp phủ sau modal, drawer | Fade | Theo phần tử chính | Fade | Theo phần tử chính |
| Toast | Trượt 16px và fade | `--d-modal`, `--ease-ios` | Fade | `--d-base` |
| Drawer menu, giỏ trượt | Trượt từ cạnh | `--d-page`, `--ease-ios` | Trượt về cạnh | `--d-slow`, `--ease-exit` |
| Bottom sheet | Trượt từ đáy | `--d-sheet`, `--ease-ios` | Trượt về đáy | `--d-slow`, `--ease-exit` |
| Chuyển bước đặt hàng | Trượt ngang 24px và fade | `--d-page`, `--ease-ios` | Fade | `--d-base` |
| Slide ảnh lớn (giới thiệu) | Fade chéo | `--d-scene`, `--ease-out` | Fade chéo | `--d-scene` |
| Cảnh 3D hiện lên sau khi tải | Fade | `--d-scene`, `--ease-out` | Không có | |
| Cuộn sang khối kế tiếp | Cuộn | `--d-scroll`, `--ease-in-out` | | |

Ảnh chính, giá và nút mua không có animation lúc tải, để không giật và không làm chậm LCP.

## 5. Cuộn theo khối

Hiện không trang nào cuộn theo khối. `SnapPage`, `SnapSection` ở `apps/web/src/components/ui/snap.tsx` giữ lại để bật lại khi chủ shop yêu cầu. Trang chủ bỏ cuộn khối 11/2026, trang sản phẩm bỏ 12/2026 (chủ shop muốn bố cục, cuộn như bình thường, theo mẫu Shop của `anchi-ui-ux`). Không tự viết scroll-snap, parallax hay cuộn bằng code ở trang, và không đưa trang khác sang cuộn khối khi chủ shop chưa yêu cầu.

- **Tốc độ chuyển khối:** trên máy tính có chuột (từ 960×640px), `lib/snap-scroll.ts` nhận bánh xe và phím (mũi tên, PageUp/PageDown, Space, Home/End) rồi cuộn sang khối kế tiếp trong `--d-scroll` với `--ease-in-out`. Hít của trình duyệt tắt (`html.snap-free`), vì CSS không cho chỉnh tốc độ.
- Touchpad còn bắn quán tính sau khi nhấc tay: một cú vuốt chỉ sang một khối, phải ngừng 220ms mới nhận cú tiếp.
- Khối dài hơn màn hình: cuộn tự nhiên bên trong tới khi chạm mép mới chuyển khối.
- Giỏ trượt, khung chat, modal, danh sách cuộn được thì tự cuộn, không chuyển khối.
- Chấm điều hướng dùng `scrollToSection`: nhảy xa thêm `--d-scroll-step` mỗi màn hình, tối đa `--d-scroll-max`.
- Điện thoại và màn thấp: giữ hít `proximity` của trình duyệt, vì chặn vuốt trên cảm ứng làm mất quán tính tự nhiên.
- **Chuyển động gắn vị trí cuộn** (`animation-timeline: view()`, `linear`), chỉ chạy khi `SnapPage` có `scrollMotion` (class `.snap-motion`). Trang sản phẩm đang tắt (12/2026, chủ shop thấy khối lùi khi cuộn giống parallax): khối đứng yên, chỉ còn cuộn theo khối. Bật lại khi chủ shop yêu cầu. Chỉ hai hiệu ứng:
  - Nội dung hiện dần 24px trong 75% đoạn vào màn, phần tử sau trễ 8%.
  - Khối đang rời màn lùi 6%, thu còn 98,5%, nhạt còn 40%.
  - Không thêm xoay, phóng to mạnh, chữ bay ngang.
- **Không dùng parallax** (11/2026, chủ shop thấy chưa hợp): ảnh và nền đứng yên trong khung, không có lớp trôi nhanh chậm khác nhau theo cuộn hay theo chuột, kể cả trong cảnh 3D. Trang giỏ hàng cũng không có khối dính (`sticky`) trôi lệch với danh sách: khối tổng tiền cuộn theo trang.
- Khối đầu trang đặt `first`: không hiện dần.

## 6. Cảnh 3D

Áp cho mọi cảnh 3D trang trí sau này (trang chủ 3D thử ở `/new-home` đã bỏ 11/2026). Mô hình đuổi theo vị trí cuộn bằng làm mượt hàm mũ theo thời gian thực (không lerp theo khung hình, để máy 120Hz không nhanh gấp đôi).

| Thông số | Giá trị |
|---|---|
| Hằng số thời gian theo cuộn | 0,45 giây (tới 95% sau khoảng 1,35 giây) |
| Tự xoay | 1 vòng / 90 giây |
| Lơ lửng | 1 chu kỳ / 8 giây, biên độ nhỏ |
| Đổi chương | Xoay thêm tối đa 50°, thu còn 85%, vật đi đúng một khung cùng nhịp chữ |

- Chuyển động tự chạy quá 5 giây (xoay, lơ lửng, khói) phải có nút "Tạm dừng chuyển động" (WCAG 2.2.2).
- Chỉ vẽ khi cảnh nằm trên màn hình. Nạp three.js sau khi trang hiện.

## 7. Giảm chuyển động

Khi `prefers-reduced-motion: reduce`:

- Bỏ slide, scale, xoay. Phần tử chỉ fade trong `--d-fast`.
- Bỏ hiện dần, lùi khối khi cuộn. Vẫn hít theo khối của trình duyệt, cuộn bằng code thì nhảy thẳng.
- Cảnh 3D: không làm mượt, không tự xoay, không khói.
- Spinner vẫn quay, chậm lại theo `loading.md`.

## 8. Cách viết

```css
.ui-sheet {
  transform: translateY(100%);
  visibility: hidden;
  transition:
    transform var(--d-slow) var(--ease-exit),
    visibility 0s linear var(--d-slow);
}
.ui-sheet.is-open {
  transform: none;
  visibility: visible;
  transition: transform var(--d-sheet) var(--ease-ios);
}
```

- Thời gian vào, ra đặt khác nhau: `transition` ở trạng thái mở là của lúc vào, ở trạng thái đóng là của lúc ra.
- Muốn có animation ra thì phần tử phải còn trong DOM tới khi hết hiệu ứng (`transitionend`).
- Không dùng `will-change` thường trực.
- JS cần chờ animation (gỡ phần tử sau khi trượt ra, hẹn giờ dự phòng) thì đọc token bằng `tokenMs`, không chép số. CMS chưa có hàm này, cần thì thêm `src/lib/motion.ts` giống web.

## 9. Nguồn

- NN/g, [Animation duration](https://www.nngroup.com/articles/animation-duration/): đa số 100–500ms, chuyển động lớn trên màn rộng khoảng 400ms, ngắn nhất mà không gắt.
- Material, [Duration & easing](https://m1.material.io/motion/duration-easing.html): thang 50–1000ms, đường cong emphasized dài 500–650ms cho chuyển động mang tính trình diễn.
- W3C, [Animation from Interactions](https://www.w3.org/WAI/WCAG21/Understanding/animation-from-interactions): chuyển động khi cuộn phải tắt được.
