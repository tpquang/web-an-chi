"use client";

import { useEffect, useState } from "react";
import type { Bead } from "@/lib/api";

// Ảnh hạt dựng 3D ngay trên máy khách bằng đúng đèn và vật liệu của cảnh vòng (bead-thumbs.ts),
// nên hạt ở danh sách chọn, chip đang kéo và hạt trên vòng cùng một màu.
// three.js chỉ nạp khi ảnh hạt cần hiện. Đang dựng thì hiện hạt xám nhạt; máy không dựng được thì hiện chấm màu của hạt
export function BeadThumb({ bead, className = "" }: { bead: Bead; className?: string }) {
  const first = bead.textures[0];
  const key = [bead.slug, bead.color, bead.sizeMm, first ? `${first.id}@${first.version}` : ""].join("|");
  const [shot, setShot] = useState<{ key: string; src: string | null } | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    let live = true;
    import("./bead-thumbs")
      .then((m) => m.beadThumb(bead))
      .then(
        (src) => live && setShot({ key, src }),
        () => live && setShot({ key, src: null }),
      );
    return () => {
      live = false;
    };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const current = shot?.key === key ? shot : null;
  return (
    <span aria-hidden className={`relative flex items-center justify-center ${className}`}>
      {current?.src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={current.src}
          alt=""
          draggable={false}
          onLoad={() => setShown(true)}
          className={`size-full transition-opacity duration-(--d-base) ease-(--ease-out) motion-reduce:transition-none ${shown ? "opacity-100" : "opacity-0"}`}
        />
      ) : (
        <span className={`size-11/12 rounded-full ${current ? "" : "bg-paper-2"}`} style={current ? { background: bead.color } : undefined} />
      )}
    </span>
  );
}
