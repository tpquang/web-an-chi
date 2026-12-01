"use client";

import { useEffect, useState, type MouseEvent, type ReactNode } from "react";
import type { Heading } from "@/lib/content";
import { scrollToY } from "@/lib/snap-scroll";
import { ChevronDownIcon } from "./icons";

// Mục lục "Trong bài này" cho bài viết và trang tự soạn: liệt kê tiêu đề mục (h2 và h3) theo thứ tự, bấm thì cuộn êm tới mục.
// Trình bày nhẹ (yêu cầu chủ shop 12/2026): không khung, không nền, không đánh số; mục đang đọc có gạch dọc mảnh màu gỗ ở đầu.
// Cuộn bằng scrollToY (--d-scroll, --ease-in-out, giảm chuyển động thì nhảy thẳng), chừa header dính.
// Link vẫn là #id thật nên không có JS, mở tab mới hay chép link đều đúng chỗ.
// side: cột phải (máy tính), dính khi cuộn; nhiều mục thì tự cuộn bên trong.
// inline: đầu nội dung (điện thoại, vì cột phải xếp xuống cuối); nhiều mục thì thu gọn, bấm mới mở

const LONG = 8;
// Tiêu đề coi là "đang đọc" khi đã lên tới dưới header một đoạn
const READ_OFFSET = 96;

const headerHeight = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 64;

// Mục đang đọc: tiêu đề cuối cùng đã cuộn qua mép trên (dưới header)
function useActiveHeading(headings: Heading[]) {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = headerHeight() + READ_OFFSET;
      let current: string | null = null;
      for (const heading of headings) {
        const el = document.getElementById(heading.id);
        if (el && el.getBoundingClientRect().top <= line) current = heading.id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [headings]);
  return active;
}

export function PostMenu({ headings, variant = "inline" }: { headings: Heading[]; variant?: "inline" | "side" }) {
  const active = useActiveHeading(headings);
  if (headings.length < 2) return null;
  const labelId = `trong-bai-${variant}`;
  const side = variant === "side";
  const list = <MenuList headings={headings} active={active} />;

  let body: ReactNode;
  if (!side && headings.length > LONG) {
    body = (
      <details className="group/menu">
        <summary id={labelId} className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm text-ink-3 [&::-webkit-details-marker]:hidden">
          Trong bài này · <span className="tabular-nums">{headings.length}</span> mục
          <ChevronDownIcon size={16} className="transition-transform duration-(--d-base) ease-(--ease-out) group-open/menu:rotate-180 motion-reduce:transition-none" />
        </summary>
        {list}
      </details>
    );
  } else {
    body = (
      <>
        <p id={labelId} className="text-sm text-ink-3">
          Trong bài này
        </p>
        {list}
      </>
    );
  }

  return (
    <nav
      aria-labelledby={labelId}
      className={
        side
          ? "lg:sticky lg:top-[calc(var(--header-h)+24px)] lg:max-h-[calc(100dvh-var(--header-h)-48px)] lg:overflow-y-auto lg:overscroll-contain"
          : "mb-10"
      }
    >
      {body}
    </nav>
  );
}

function go(event: MouseEvent<HTMLAnchorElement>, id: string) {
  const target = document.getElementById(id);
  if (!target || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
  event.preventDefault();
  scrollToY(target.getBoundingClientRect().top + window.scrollY - headerHeight() - 24);
  history.replaceState(history.state, "", `#${id}`);
  // Trình đọc màn hình đọc tiếp từ mục vừa tới; tiêu đề không nằm trong thứ tự Tab
  target.setAttribute("tabindex", "-1");
  target.focus({ preventScroll: true });
}

function MenuList({ headings, active }: { headings: Heading[]; active: string | null }) {
  return (
    <ol className="mt-2">
      {headings.map((heading) => {
        const current = heading.id === active;
        return (
          <li key={heading.id}>
            <a
              href={`#${heading.id}`}
              onClick={(event) => go(event, heading.id)}
              aria-current={current ? "location" : undefined}
              className={`flex min-h-11 items-center border-l py-1.5 text-sm leading-snug transition-colors duration-(--d-base) ease-(--ease-out) hover:text-ink ${
                heading.type === "h3" ? "pl-6" : "pl-3"
              } ${current ? "border-wood text-ink" : "border-transparent text-ink-3"}`}
            >
              {heading.text}
            </a>
          </li>
        );
      })}
    </ol>
  );
}
