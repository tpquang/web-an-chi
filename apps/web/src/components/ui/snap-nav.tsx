"use client";

import { useEffect, useState, type MouseEvent } from "react";
import { installSnapScroll, scrollToSection } from "@/lib/snap-scroll";

export type SnapNavItem = { id: string; label: string };

// Chấm điều hướng dọc cạnh trái (màn rộng): biết đang ở khối nào, bấm để tới khối đó.
// Cạnh phải đã có tab giỏ hàng nên đặt bên trái. Danh sách có sẵn trong HTML server, chỉ khối đang xem đổi ở client
export function SnapNav({ items }: { items: SnapNavItem[] }) {
  const [current, setCurrent] = useState(items[0]?.id);

  useEffect(() => {
    const sections = items.map((item) => document.getElementById(item.id)).filter((el): el is HTMLElement => el !== null);
    // Khối chiếm giữa màn hình là khối đang xem
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setCurrent(entry.target.id);
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [items]);

  // Bánh xe và phím chuyển khối theo tốc độ --d-scroll của site (máy tính có chuột)
  useEffect(() => installSnapScroll(), []);

  function go(event: MouseEvent<HTMLAnchorElement>, id: string) {
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    scrollToSection(target);
    // Chuyển focus vào khối để bàn phím và trình đọc màn hình đi tiếp từ đó
    target.focus({ preventScroll: true });
  }

  return (
    <nav aria-label="Các phần của trang" className="fixed top-1/2 left-2 z-(--z-sticky) hidden -translate-y-1/2 lg:block">
      <ol className="flex flex-col">
        {items.map((item) => {
          const on = item.id === current;
          return (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                onClick={(event) => go(event, item.id)}
                aria-current={on ? "location" : undefined}
                className="group relative flex size-11 items-center justify-center"
              >
                <span
                  aria-hidden
                  className={`block rounded-full transition-[background-color,scale] duration-(--d-base) ease-(--ease-out) motion-reduce:transition-none ${
                    on ? "size-2.5 bg-wood" : "size-2 bg-line-strong group-hover:bg-ink-3"
                  }`}
                />
                <span className="pointer-events-none absolute left-12 rounded-full bg-surface px-3 py-1 text-[13px] whitespace-nowrap text-ink opacity-0 shadow-e2 transition-opacity duration-(--d-fast) group-hover:opacity-100 group-focus-visible:opacity-100">
                  {item.label}
                </span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
