import * as THREE from "three";
import type { Bead } from "@/lib/api";
import { beadGeometry, beadMaterial, lightScene } from "./bead-look";

// Ảnh hạt cho danh sách chọn, dựng bằng đúng đèn, vật liệu, ảnh vân của cảnh 3D (bead-look.ts)
// nên hạt bên cạnh cùng màu với hạt trên vòng. Một renderer dùng chung, chụp lần lượt, rảnh thì giải phóng
// để không giữ thêm một WebGL context bên cạnh cảnh vòng

// Cạnh ảnh, gấp đôi khung lớn nhất (64px) cho màn hình nét
export const THUMB_PX = 128;
const IDLE_MS = 4000;
// Hướng nhìn: hơi cao như góc nhìn vòng
const VIEW = new THREE.Vector3(0, 0.32, 0.95).normalize();

type Studio = { renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera; pmrem: THREE.PMREMGenerator };
let studio: Studio | null = null;
let idle: ReturnType<typeof setTimeout> | undefined;
let queue: Promise<unknown> = Promise.resolve();
const shots = new Map<string, Promise<string | null>>();

// Ảnh đổi khi hạt đổi màu, chất liệu, cỡ hay ảnh vân đầu tiên đổi
const shotKey = (bead: Bead) => {
  const t = bead.textures[0];
  return [bead.kind, bead.finish, bead.color, bead.sizeMm, t ? `${t.id}@${t.version}` : ""].join("|");
};

function open(): Studio {
  clearTimeout(idle);
  if (studio) return studio;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(THUMB_PX, THUMB_PX, false);
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const { pmrem } = lightScene(scene, renderer);
  studio = { renderer, scene, camera: new THREE.PerspectiveCamera(30, 1, 0.01, 50), pmrem };
  return studio;
}

function close() {
  if (!studio) return;
  studio.pmrem.dispose();
  studio.scene.environment?.dispose();
  studio.renderer.dispose();
  studio.renderer.forceContextLoss();
  studio = null;
}

async function shoot(bead: Bead): Promise<string | null> {
  const { mat, ready } = beadMaterial(bead, 0);
  await ready;
  const s = open();
  const geometry = beadGeometry(bead);
  const mesh = new THREE.Mesh(geometry, mat);
  // Lỗ xâu nằm ngang như hạt trên vòng nhìn từ trước, camera hơi cao như góc nhìn vòng
  mesh.rotation.y = Math.PI / 2;
  s.scene.add(mesh);
  // Hạt đầy 92% khung: kho hạt tự co khung theo cỡ hạt để so to nhỏ
  geometry.computeBoundingSphere();
  const fit = 1 / Math.sin(Math.atan(0.92 * Math.tan(THREE.MathUtils.degToRad(s.camera.fov / 2))));
  s.camera.position.copy(VIEW).multiplyScalar(geometry.boundingSphere!.radius * fit);
  s.camera.lookAt(0, 0, 0);
  try {
    s.renderer.render(s.scene, s.camera);
    const blob = await new Promise<Blob | null>((resolve) => s.renderer.domElement.toBlob(resolve, "image/webp", 0.9));
    return blob ? URL.createObjectURL(blob) : null;
  } finally {
    mesh.removeFromParent();
    geometry.dispose();
    mat.dispose();
    idle = setTimeout(close, IDLE_MS);
  }
}

// URL ảnh hạt (blob:), null khi máy không dựng được WebGL thì nơi gọi hiện chấm màu
export function beadThumb(bead: Bead): Promise<string | null> {
  const key = shotKey(bead);
  let shot = shots.get(key);
  if (!shot) {
    shot = queue.then(() => shoot(bead)).catch(() => null);
    queue = shot;
    shots.set(key, shot);
  }
  return shot;
}
