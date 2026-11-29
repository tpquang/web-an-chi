# Web An Chi

Website bán trầm hương.

| Thư mục | Công nghệ | Cổng dev |
| --- | --- | --- |
| `apps/api` | Node.js, Express 5, Prisma 7, PostgreSQL | 4000 |
| `apps/web` | Next.js 16, Tailwind CSS 4 | 3000 |
| `apps/cms` | React 19, Vite, Tailwind CSS 4 | 3001 |
| `design` | Token màu dùng chung | |
| `docs` | [Tài liệu dự án](docs/README.md) | |
| `.claude/skills` | Rule của dự án, xem [CLAUDE.md](CLAUDE.md) | |

## Chạy nhanh

```bash
npm start
```

Hoặc bấm đúp `start.command` trong Finder. Script `scripts/dev.sh` tự cài thư viện và tạo `.env` nếu thiếu, mở Docker nếu đang tắt, bật PostgreSQL, áp migration mới, rồi chạy cả API, web, CMS. Ctrl+C để dừng.

**Windows:** bấm đúp `start.cmd`, chạy `scripts/dev.ps1` với các bước như trên. Lần đầu mở Command Prompt ở thư mục dự án và chạy `start.cmd seed` để nạp thêm dữ liệu mẫu. Cần cài sẵn Node.js 22 và Docker Desktop.

## Chạy lần đầu

Cần Node.js 22.12 trở lên và PostgreSQL ở cổng 5433 (`npm run db:up` dùng Docker).

```bash
npm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
cp apps/cms/.env.example apps/cms/.env
npm run db:up
npm run db:migrate
npm run db:seed
npm run dev
```

Dữ liệu seed chép từ production: [apps/api/prisma/sample-data.json](apps/api/prisma/sample-data.json) gồm sản phẩm, bài viết, đợt nhập (kèm danh mục, nguyên liệu, nhà cung cấp, chủ đề bài viết mà ba phần này cần), ảnh ở `apps/api/prisma/sample-media/`. Không sửa tay. Sửa trên CMS production, rồi chạy `npm run db:pull-seed` để chép về (cần SSH vào VPS, ghi `PROD_SSH=root@<ip>` vào `.pull-seed.env`). Sau đó chạy `npm run db:seed:reset -w @an-chi/api` để database dev giống production. File seed không có dữ liệu phát sinh (khách, đơn, chat, nhân viên, sổ kho, chi phí, tồn kho) và cấu hình cửa hàng, trang chủ, SEO, hạt vòng: những phần này database dev tự giữ, sửa ở CMS local.

Đăng nhập CMS ở http://localhost:3001 bằng `ADMIN_EMAIL`, `ADMIN_PASSWORD` trong `apps/api/.env` (mặc định `admin@example.com` / `anchi-dev-123`). Đổi cả ba biến `ADMIN_*`, `AUTH_SECRET` ở môi trường thật.

Seed không tạo khách. Muốn thử tài khoản khách thì đăng ký ở `/dang-ky`, hoặc đặt một đơn rồi dùng nút đăng nhập nhanh khi `DEV_LOGIN=on`.

Khi chạy dev có các lối tắt để test giao diện: nút **Đăng nhập nhanh** trên màn đăng nhập CMS, nút đăng nhập nhanh bằng khách mẫu ở `/dang-nhap` của web (cả hai cần `DEV_LOGIN=on` trong `apps/api/.env`), và các nút **điền nhanh khách mẫu** ở trang thanh toán. Cả hai không có trong bản build production; API bỏ qua `DEV_LOGIN` khi `NODE_ENV=production`.

## Lệnh thường dùng

| Lệnh | Tác dụng |
| --- | --- |
| `npm start` | Bật Docker, database, migration rồi chạy cả 3 app |
| `npm run dev` | Chạy cả 3 app, khi database đã bật |
| `npm run build` | Build cả 3 app |
| `npm run typecheck` | Kiểm tra kiểu |
| `npm run db:up` / `db:down` | Bật / tắt PostgreSQL |
| `npm run db:migrate` | Tạo và áp dụng migration |
| `npm run db:seed` | Nạp dữ liệu mẫu |
