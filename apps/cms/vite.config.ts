import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  // API_PROXY_TARGET (vd. https://mun.tramhuonganchi.vn): chuyển /api của dev server lên API đó,
  // để CMS local dùng backend thật mà không vướng CORS. Khi bật thì đặt VITE_API_URL=http://localhost:3001.
  const proxyTarget = loadEnv(mode, process.cwd(), "").API_PROXY_TARGET;

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 3001,
      strictPort: true,
      // start.cmd lan đặt LAN_HOST để máy khác trong mạng mở được CMS
      host: process.env.LAN_HOST ? true : undefined,
      proxy: proxyTarget ? { "/api": { target: proxyTarget, changeOrigin: true, secure: true } } : undefined,
    },
  };
});
