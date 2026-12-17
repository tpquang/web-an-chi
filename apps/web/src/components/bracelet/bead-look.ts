import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Bead } from "@/lib/api";

// Vẻ ngoài của hạt dùng chung cho cảnh 3D (bracelet-scene.tsx) và ảnh hạt ở danh sách chọn (bead-thumbs.ts):
// cùng đèn, cùng vật liệu, cùng ảnh vân thì hạt bên cạnh và hạt trên vòng mới cùng màu

// Đơn vị trong cảnh là cm
export const MM = 0.1;

type TextureRef = Bead["textures"][number];
const beadTextureUrl = (texture: TextureRef) => `/api/bead-textures/${texture.id}?v=${texture.version}`;

// Đèn và môi trường phản chiếu. Đổi ở đây thì cả vòng lẫn ảnh hạt đổi theo
export function lightScene(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.add(new THREE.HemisphereLight(0xfff4e6, 0x3a2a1f, 0.9));
  const sun = new THREE.DirectionalLight(0xffe2c0, 1.6);
  sun.position.set(6, 12, 9);
  scene.add(sun);
  return { pmrem, sun };
}

// Số ngẫu nhiên cố định theo key của hạt: cùng hạt thì luôn ra cùng số, hạt cạnh nhau ra số khác hẳn nhau
export function beadSeed(key: number) {
  let h = Math.imul(key ^ 0x9e3779b9, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

// Góc xoay hạt quanh lỗ xâu: hạt thật xâu vào dây ở góc bất kỳ nên mỗi hạt lộ một mảng vân khác
export const beadRoll = (seed: number) => ((seed % 3600) / 3600) * Math.PI * 2;

// Vân gỗ vẽ bằng canvas để hạt trầm không trơn như nhựa khi chưa có ảnh thật.
// Vẽ bằng số ngẫu nhiên cố định theo màu để ảnh hạt bên cạnh và hạt trên vòng ra cùng một vân
const grainCache = new Map<string, THREE.CanvasTexture>();
function grain(color: string) {
  const cached = grainCache.get(color);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 256, 128);
  const base = new THREE.Color(color);
  let seed = [...color].reduce((sum, ch) => sum * 31 + ch.charCodeAt(0), 7) % 2147483647 || 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) {
    const shade = base.clone().offsetHSL(0, 0, (random() - 0.55) * 0.16);
    ctx.strokeStyle = `#${shade.getHexString()}`;
    ctx.globalAlpha = 0.35 + random() * 0.4;
    ctx.lineWidth = 0.6 + random() * 2.4;
    ctx.beginPath();
    const y = random() * 128;
    ctx.moveTo(0, y);
    for (let x = 0; x <= 256; x += 16) ctx.lineTo(x, y + Math.sin(x / 30 + i) * 5 + (random() - 0.5) * 3);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  grainCache.set(color, texture);
  return texture;
}

// Ảnh vân từ CMS. Cách bọc giống hệt phần xem trước ở apps/cms/src/components/BeadPreview.tsx:
// hai cực của hạt nằm ở lỗ xâu dây, ảnh lặp gương hai lần quanh hạt nên nối liền mà không cần chỉnh ảnh.
// Ảnh đã tải thì promise xong ngay trong microtask, trước khung hình kế tiếp, nên hạt không chớp vân giả
const photoCache = new Map<string, Promise<THREE.Texture | null>>();
function photo(texture: TextureRef) {
  const url = beadTextureUrl(texture);
  let pending = photoCache.get(url);
  if (!pending) {
    pending = new Promise((resolve) => {
      const tex = new THREE.TextureLoader().load(
        url,
        () => resolve(tex),
        undefined,
        () => {
          // Lỗi mạng: lần sau thử tải lại, lần này hạt giữ vân giả
          photoCache.delete(url);
          tex.dispose();
          resolve(null);
        },
      );
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.MirroredRepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.repeat.set(2, 1);
      tex.anisotropy = 8;
    });
    photoCache.set(url, pending);
  }
  return pending;
}

// Ảnh vân cho một hạt: chất liệu có nhiều ảnh thì chia theo seed để hạt trên vòng đan xen ngẫu nhiên.
// seed 0 là ảnh đầu tiên, dùng cho ảnh hạt ở danh sách chọn
export const pickTexture = (bead: Bead, seed: number): TextureRef | null => (bead.textures.length ? bead.textures[seed % bead.textures.length] : null);

// ready xong khi ảnh vân đã gắn vào vật liệu (hoặc tải lỗi), để chụp ảnh hạt đúng lúc
export function beadMaterial(bead: Bead, seed = 0): { mat: THREE.MeshStandardMaterial; ready: Promise<void> } {
  const texture = pickTexture(bead, seed);
  const roughness = texture?.roughness;
  const mat =
    bead.finish === "metal" ? new THREE.MeshStandardMaterial({ color: bead.color, metalness: 1, roughness: roughness ?? 0.28 })
    : bead.finish === "stone" ? new THREE.MeshPhysicalMaterial({ color: bead.color, roughness: roughness ?? 0.12, clearcoat: 1, transmission: texture ? 0 : 0.25, thickness: 0.5 })
    : new THREE.MeshStandardMaterial({ map: grain(bead.color), roughness: roughness ?? 0.5, metalness: 0 });
  mat.emissive.setHex(0x6b4a1c);
  mat.emissiveIntensity = 0;
  // Có ảnh vân thì hiện vân giả trước, ảnh tải xong mới thay để hạt không trắng trơn lúc chờ
  const ready = texture
    ? photo(texture).then((tex) => {
        if (!tex) return;
        mat.map = tex;
        // Ảnh nhân với màu vật liệu: hệ số sáng tối chỉnh ở CMS, 1 là giữ nguyên ảnh
        mat.color.setScalar(texture.brightness);
        mat.needsUpdate = true;
      })
    : Promise.resolve();
  return { mat, ready };
}

export function beadGeometry(bead: Bead) {
  const r = (bead.sizeMm * MM) / 2;
  // Chặn hạt dẹt như con lăn, charm hơi dẹt, hạt tròn đều
  if (bead.kind === "CHARM" && bead.sizeMm <= 6) return new THREE.CylinderGeometry(r * 1.4, r * 1.4, r * 1.6, 32).rotateZ(Math.PI / 2);
  // Xoay để hai cực của hình cầu nằm theo lỗ xâu (trục z của hạt là tiếp tuyến vòng)
  const g = new THREE.SphereGeometry(r, 40, 28).rotateX(Math.PI / 2);
  if (bead.kind === "CHARM") g.scale(0.85, 1.05, 1.05);
  return g;
}
