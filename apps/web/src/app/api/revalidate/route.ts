import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { API_CACHE_TAG } from "@/lib/api";

// API gọi sau mỗi lần CMS lưu để web bỏ dữ liệu cũ ngay (bài nháp, sản phẩm ẩn...).
// Thiếu REVALIDATE_SECRET hoặc sai mã thì trả 404 như route không tồn tại
function authorized(header: string | null) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret || !header) return false;
  const a = Buffer.from(header);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  if (!authorized(request.headers.get("x-revalidate-secret"))) return new Response("Not found", { status: 404 });
  // expire: 0 thì lần xem kế tiếp chờ lấy dữ liệu mới, không trả bản cũ
  revalidateTag(API_CACHE_TAG, { expire: 0 });
  return Response.json({ ok: true });
}
