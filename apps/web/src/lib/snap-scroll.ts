"use client";

// Cuộn theo khối có tốc độ do site quyết định. scroll-snap của CSS để trình duyệt tự chọn tốc độ (Chrome hít rất nhanh),
// nên trên máy tính có chuột, code này nhận bánh xe và phím rồi tự cuộn sang khối kế tiếp trong --d-scroll với --ease-in-out.
// Điện thoại và máy bật giảm chuyển động giữ hít của trình duyệt. Quy tắc ở skill anchi-motion

import { tokenMs } from "./motion";

const ACTIVE_QUERY = "(min-width: 960px) and (min-height: 640px) and (pointer: fine) and (prefers-reduced-motion: no-preference)";
// Touchpad còn bắn sự kiện quán tính khá lâu sau khi nhấc tay: phải im lặng chừng này mới nhận cú cuộn mới
const QUIET_MS = 220;

const root = () => document.documentElement;
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Đọc đường cong từ token --ease-in-out để JS và CSS cùng một nhịp
function tokenEase(): (t: number) => number {
  const match = getComputedStyle(root()).getPropertyValue("--ease-in-out").match(/cubic-bezier\(([^)]+)\)/);
  const [x1, y1, x2, y2] = match ? match[1].split(",").map(Number) : [0.65, 0, 0.35, 1];
  const bez = (a: number, b: number, t: number) => 3 * a * t * (1 - t) ** 2 + 3 * b * t ** 2 * (1 - t) + t ** 3;
  return (x) => {
    // Tìm t ứng với x bằng chia đôi, đủ chính xác cho cuộn trang
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (bez(x1, x2, mid) < x) lo = mid;
      else hi = mid;
    }
    return bez(y1, y2, (lo + hi) / 2);
  };
}

const padTop = () => parseFloat(getComputedStyle(root()).scrollPaddingTop) || 0;
const maxScroll = () => root().scrollHeight - window.innerHeight;

// Các điểm dừng: đỉnh từng khối (trừ header dính) và đáy trang (footer)
function stops() {
  const pad = padTop();
  const list = [...document.querySelectorAll<HTMLElement>(".snap-section")].map((el) => Math.round(el.getBoundingClientRect().top + window.scrollY - pad));
  list.push(maxScroll());
  return [...new Set(list.map((y) => Math.min(Math.max(y, 0), maxScroll())))].sort((a, b) => a - b);
}

let frame = 0;
let animating = false;
let freeHolds = 0;

// Tắt hít của trình duyệt trong lúc code đang cuộn
function holdFree(on: boolean) {
  freeHolds += on ? 1 : -1;
  root().classList.toggle("snap-free", freeHolds > 0);
}

export function cancelSnapScroll() {
  if (!animating) return;
  cancelAnimationFrame(frame);
  animating = false;
  holdFree(false);
}

export function scrollToY(target: number) {
  cancelSnapScroll();
  const from = window.scrollY;
  const to = Math.min(Math.max(target, 0), maxScroll());
  if (Math.abs(to - from) < 1) return;
  if (reducedMotion()) {
    window.scrollTo(0, to);
    return;
  }
  // Xa hơn một màn hình thì lâu hơn một chút, có trần, để nhảy nhiều khối vẫn êm mà không lê thê
  const screens = Math.abs(to - from) / window.innerHeight;
  const duration = Math.min(tokenMs("--d-scroll", 900) + Math.max(0, Math.ceil(screens) - 1) * tokenMs("--d-scroll-step", 160), tokenMs("--d-scroll-max", 1400));
  const ease = tokenEase();
  const start = performance.now();
  animating = true;
  holdFree(true);
  const step = (now: number) => {
    const t = Math.min((now - start) / duration, 1);
    window.scrollTo(0, from + (to - from) * ease(t));
    if (t < 1) frame = requestAnimationFrame(step);
    else {
      animating = false;
      holdFree(false);
    }
  };
  frame = requestAnimationFrame(step);
}

export function scrollToSection(el: HTMLElement) {
  scrollToY(el.getBoundingClientRect().top + window.scrollY - padTop());
}

// Phần tử tự cuộn được theo hướng này (giỏ trượt, khung chat, danh sách) thì để nó cuộn, không chuyển khối
function scrollsInside(target: EventTarget | null, dir: number) {
  for (let el = target instanceof Element ? target : null; el && el !== document.body; el = el.parentElement) {
    if (el.closest('[role="dialog"], [aria-modal="true"]')) return true;
    const { overflowY } = getComputedStyle(el);
    if ((overflowY === "auto" || overflowY === "scroll") && el.scrollHeight > el.clientHeight) {
      if (dir > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
    }
  }
  return false;
}

const EDITABLE = 'input, textarea, select, [contenteditable="true"], [role="slider"], [role="listbox"], [role="menu"], [role="combobox"], [role="tablist"]';

// Bước kế tiếp theo hướng dir. null: để trình duyệt cuộn tự nhiên (khối dài hơn màn hình còn chữ chưa đọc)
function nextStop(dir: number): number | null {
  const y = window.scrollY;
  const list = stops();
  const view = window.innerHeight - padTop();
  let i = 0;
  while (i + 1 < list.length && list[i + 1] <= y + 1) i++;
  const start = list[i];
  const end = list[i + 1] ?? maxScroll() + view;
  const long = end - start > view + 2;
  if (long && dir > 0 && y + view < end - 2) return null;
  if (long && dir < 0 && y > start + 2) return null;
  if (dir > 0) return list.find((s) => s > y + 2) ?? null;
  return [...list].reverse().find((s) => s < y - 2) ?? null;
}

// Gắn bộ cuộn theo khối khi màn hình đủ điều kiện, trả về hàm gỡ
export function installSnapScroll() {
  const query = window.matchMedia(ACTIVE_QUERY);
  let detach = () => {};

  const attach = () => {
    let lastWheel = 0;
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY) || event.deltaY === 0) return;
      const dir = Math.sign(event.deltaY);
      if (scrollsInside(event.target, dir)) return;
      const now = performance.now();
      const quiet = now - lastWheel > QUIET_MS;
      lastWheel = now;
      if (animating || !quiet) {
        event.preventDefault();
        return;
      }
      const target = nextStop(dir);
      if (target === null) return;
      event.preventDefault();
      scrollToY(target);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const el = event.target as Element | null;
      if (el?.closest?.(EDITABLE) || el?.closest?.('[role="dialog"]')) return;
      // Phím cách trên nút, link, công tắc là để bấm chúng
      if (event.key === " " && el?.closest?.('button, a, summary, [role="button"], [role="switch"], [role="checkbox"]')) return;
      const down = ["PageDown", "ArrowDown"].includes(event.key) || (event.key === " " && !event.shiftKey);
      const up = ["PageUp", "ArrowUp"].includes(event.key) || (event.key === " " && event.shiftKey);
      if (event.key === "Home" || event.key === "End") {
        event.preventDefault();
        scrollToY(event.key === "Home" ? 0 : maxScroll());
        return;
      }
      if (!down && !up) return;
      if (animating) return event.preventDefault();
      const target = nextStop(down ? 1 : -1);
      if (target === null) return;
      event.preventDefault();
      scrollToY(target);
    };
    // Kéo thanh cuộn, tìm chữ trên trang, bấm link neo: xong thì về khối gần nhất nếu đang lỡ giữa hai khối
    const onScrollEnd = () => {
      if (animating) return;
      const y = window.scrollY;
      const list = stops();
      const view = window.innerHeight - padTop();
      let i = 0;
      while (i + 1 < list.length && list[i + 1] <= y + 1) i++;
      const end = list[i + 1] ?? maxScroll() + view;
      // Đang đọc giữa khối dài thì để yên
      if (end - list[i] > view + 2 && y + view <= end) return;
      const nearest = list.reduce((best, s) => (Math.abs(s - y) < Math.abs(best - y) ? s : best), list[0]);
      if (Math.abs(nearest - y) > 2 && Math.abs(nearest - y) < view * 0.5) scrollToY(nearest);
    };
    // Khách tự chạm, bấm thanh cuộn: dừng ngay ở vị trí hiện tại
    const stop = () => cancelSnapScroll();

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    window.addEventListener("scrollend", onScrollEnd);
    window.addEventListener("pointerdown", stop);
    holdFree(true);
    detach = () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scrollend", onScrollEnd);
      window.removeEventListener("pointerdown", stop);
      cancelSnapScroll();
      holdFree(false);
      detach = () => {};
    };
  };

  const update = () => {
    detach();
    if (query.matches) attach();
  };
  update();
  query.addEventListener("change", update);
  return () => {
    query.removeEventListener("change", update);
    detach();
  };
}
