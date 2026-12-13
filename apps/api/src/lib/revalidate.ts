import { env } from "../env.js";

// Báo web xoá cache dữ liệu (POST /api/revalidate) sau khi CMS ghi dữ liệu.
// Gộp các lần gọi trong 1 giây, không chờ kết quả. Thiếu WEB_URL hoặc REVALIDATE_SECRET thì không làm gì,
// web tự làm mới sau 60 giây như trước
const DEBOUNCE_MS = 1000;
const TIMEOUT_MS = 5000;
let timer: NodeJS.Timeout | null = null;

export function scheduleRevalidate() {
  if (!env.WEB_URL || !env.REVALIDATE_SECRET) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    void notifyWeb();
  }, DEBOUNCE_MS);
  timer.unref();
}

async function notifyWeb() {
  try {
    const res = await fetch(`${env.WEB_URL}/api/revalidate`, {
      method: "POST",
      headers: { "x-revalidate-secret": env.REVALIDATE_SECRET! },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) console.warn(`[revalidate] web trả ${res.status}`);
  } catch (error) {
    console.warn("[revalidate] không gọi được web:", error instanceof Error ? error.message : error);
  }
}
