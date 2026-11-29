// Đọc token thời lượng ở design/tokens.css cho JS (hẹn giờ chờ animation, cuộn bằng code), để JS và CSS cùng một nhịp.
// Chỉ gọi ở client. Quy tắc ở skill anchi-motion
export function tokenMs(name: string, fallback: number) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const n = parseFloat(value);
  if (Number.isNaN(n)) return fallback;
  return value.endsWith("ms") ? n : value.endsWith("s") ? n * 1000 : n;
}
