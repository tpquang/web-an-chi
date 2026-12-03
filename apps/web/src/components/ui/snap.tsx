import type { ReactNode } from "react";
import { frameClass } from "./layout";
import { SnapNav, type SnapNavItem } from "./snap-nav";

// Trang cuộn theo từng khối vừa khung hình. Bật scrollMotion thì nội dung hiện dần khi vào và lùi nhẹ khi rời màn hình.
// Hiệu ứng là CSS trong app/globals.css (scroll-snap, animation-timeline: view()), không chạy JS khi cuộn.
// Trình duyệt chưa hỗ trợ animation-timeline vẫn cuộn theo khối, chỉ không có chuyển động. Quy tắc ở skill anchi-motion

export function SnapPage({ sections, scrollMotion = false, children }: { sections: SnapNavItem[]; scrollMotion?: boolean; children: ReactNode }) {
  return (
    <div className={scrollMotion ? "snap-page snap-motion" : "snap-page"}>
      {sections.length > 1 && <SnapNav items={sections} />}
      {children}
    </div>
  );
}

type SectionProps = {
  id: string;
  /** Tiêu đề h2 của khối, để trình đọc màn hình gọi tên khối */
  labelledBy?: string;
  /** Khối tối than gỗ, mỗi trang tối đa một */
  tone?: "paper" | "night";
  /** Lớp nền đứng yên phía sau nội dung, thường là ảnh fill */
  background?: ReactNode;
  /** Khối đầu trang: không hiện dần khi tải, theo luật ảnh chính, giá, nút mua không có animation lúc tải */
  first?: boolean;
  children: ReactNode;
  className?: string;
};

export function SnapSection({ id, labelledBy, tone = "paper", background, first, children, className = "" }: SectionProps) {
  return (
    <section
      id={id}
      // Đích của chấm điều hướng: nhận focus bằng code, không nằm trong thứ tự Tab
      tabIndex={-1}
      aria-labelledby={labelledBy}
      className={`snap-section relative isolate flex min-h-(--snap-h) flex-col justify-center overflow-hidden py-10 lg:py-14 ${
        tone === "night" ? "bg-night text-on-night" : ""
      } ${className}`}
    >
      {background && (
        <div aria-hidden className="absolute inset-0 -z-10">
          {background}
        </div>
      )}
      <div className={`snap-inner ${frameClass} ${first ? "" : "snap-reveal"}`}>{children}</div>
    </section>
  );
}
