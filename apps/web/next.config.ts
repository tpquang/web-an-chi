import type { NextConfig } from "next";

// Chỉ tối ưu ảnh từ tên miền đã khai báo, để /_next/image không thành proxy ảnh cho bất kỳ ai
const imageHosts = (process.env.IMAGE_HOSTNAMES ?? "")
  .split(",")
  .map((host) => host.trim())
  .filter(Boolean);

// HSTS chỉ khi site chạy https, để bản LAN, dev qua http không bị trình duyệt ép sang https
const https = (process.env.NEXT_PUBLIC_SITE_URL ?? "").startsWith("https://");
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  ...(https ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }] : []),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers: async () => [
    { source: "/:path*", headers: securityHeaders },
    // File Word mẫu cho tải ở trang tự soạn: khách tìm thấy qua trang chứa nó, không để Google index riêng file
    { source: "/van-ban/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
  ],
  // Link ngắn in lên bao bì, danh thiếp. Chuyển tạm (307) vì trình duyệt nhớ 308 mãi, đổi trang Zalo, Facebook sau này
  // thì khách cũ vẫn bị đưa về link cũ. Thêm link ngắn mới thì thêm slug vào RESERVED_PAGE_SLUGS (apps/api admin.pages.ts)
  redirects: async () => [
    { source: "/zalo", destination: "https://zalo.me/25831658046762596", permanent: false },
    { source: "/facebook", destination: "https://www.facebook.com/profile.php?id=61596529257738", permanent: false },
  ],
  // Mỗi lần build trên VPS có mã riêng (scripts/update.sh đặt). Tab đang mở bản cũ bấm sang trang khác
  // sẽ tải lại hẳn trang thay vì ghép JS mới với HTML cũ
  // start.cmd lan đặt LAN_HOST để máy khác trong mạng tải được JS lúc chạy dev
  allowedDevOrigins: process.env.LAN_HOST ? [process.env.LAN_HOST] : undefined,
  deploymentId: process.env.DEPLOYMENT_ID || undefined,
  images: {
    remotePatterns: imageHosts.map((hostname) => ({ protocol: "https", hostname })),
    // Ảnh trang chủ có ?v= theo lần tải; ảnh tĩnh khác không có query
    // Ảnh vân hạt có ?v= theo lần sửa, thu nhỏ cho cảnh 3D (beadTextureUrl ở src/lib/bracelet.ts)
    localPatterns: [{ pathname: "/api/site-images/**" }, { pathname: "/api/bead-textures/**" }, { pathname: "/**", search: "" }],
  },
  experimental: {
    // Trên ổ ExFAT, macOS sinh file ._* trong thư mục cache và Turbopack không đọc được,
    // khiến từ lần chạy thứ hai trở đi bị lỗi "Failed to open database".
    turbopackFileSystemCacheForDev: false,
    turbopackFileSystemCacheForBuild: false,
  },
};

export default nextConfig;
