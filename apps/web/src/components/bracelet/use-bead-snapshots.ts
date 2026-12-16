"use client";

import { useEffect, useState } from "react";
import type { Bead } from "@/lib/api";

// Ảnh hạt 3D chụp tạm cho hạt chưa có ảnh chụp từ CMS (beadSnapshots ở bracelet-scene.tsx), dùng tới khi shop tải ảnh vân
// chính thức. Kho hạt và form khởi tạo dùng chung một lần chụp; cùng chunk three.js với khung 3D nên không tải thêm.
// Chưa chụp xong, máy không có WebGL hoặc lúc render ở server thì trả map rỗng, nơi dùng hiện chấm màu
let cache: { key: string; shots: Promise<Map<string, string>> } | null = null;

export function useBeadSnapshots(beads: Bead[]) {
  const need = beads.filter((bead) => !bead.texture?.thumb);
  const key = need.map((bead) => `${bead.slug}:${bead.color}:${bead.finish}:${bead.sizeMm}:${bead.texture?.version ?? ""}`).join("|");
  const [shots, setShots] = useState<Map<string, string>>(() => new Map());

  useEffect(() => {
    if (!key) return;
    if (cache?.key !== key) cache = { key, shots: import("./bracelet-scene").then((m) => m.beadSnapshots(need)) };
    let live = true;
    cache.shots.then((map) => live && setShots(map)).catch(() => {});
    return () => {
      live = false;
    };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  return shots;
}
