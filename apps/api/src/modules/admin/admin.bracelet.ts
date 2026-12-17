import express, { Router } from "express";
import { z } from "zod";
import { imageInfo } from "../../lib/image.js";
import { prisma } from "../../lib/prisma.js";
import { HttpError } from "../../middleware/errors.js";

export const adminBraceletRouter = Router();

// Quy cách ảnh vân, CMS cũng kiểm theo đúng các số này trước khi gửi.
// maxPerMaterial: số ảnh tối đa mỗi chất liệu, đủ để hạt trên vòng khác nhau mà database không phình
export const TEXTURE_SPEC = { side: 1024, maxBytes: 3_000_000, maxPerMaterial: 6 } as const;

const textureInfo = { id: true, material: true, roughness: true, brightness: true, createdAt: true, updatedAt: true } as const;
const withVersion = <T extends { updatedAt: Date }>(t: T) => ({ ...t, version: t.updatedAt.getTime() });

// Mỗi chất liệu đang có trong kho hạt kèm các ảnh vân đã tải, ảnh cũ nhất trước
adminBraceletRouter.get("/bead-textures", async (_req, res) => {
  const [groups, textures] = await Promise.all([
    prisma.bead.groupBy({ by: ["material", "finish"], _count: { _all: true }, _min: { sizeMm: true }, _max: { sizeMm: true } }),
    prisma.beadTexture.findMany({ select: textureInfo, orderBy: { createdAt: "asc" } }),
  ]);
  const byMaterial = new Map<string, ReturnType<typeof withVersion<(typeof textures)[number]>>[]>();
  for (const t of textures) byMaterial.set(t.material, [...(byMaterial.get(t.material) ?? []), withVersion(t)]);
  const materials = new Map<string, { material: string; finish: string; beads: number; minMm: number; maxMm: number }>();
  for (const g of groups) {
    const row = materials.get(g.material);
    const count = g._count._all;
    if (!row || count > row.beads) materials.set(g.material, { material: g.material, finish: g.finish, beads: (row?.beads ?? 0) + count, minMm: Math.min(row?.minMm ?? Infinity, g._min.sizeMm ?? 0), maxMm: Math.max(row?.maxMm ?? 0, g._max.sizeMm ?? 0) });
    else row.beads += count;
  }
  const data = [...materials.values()]
    .sort((a, b) => a.material.localeCompare(b.material, "vi"))
    .map((m) => ({ ...m, textures: (byMaterial.get(m.material) ?? []).map(({ material: _, createdAt: __, ...t }) => t) }));
  res.json({ data });
});

async function knownMaterial(material: string) {
  const [bead, raw] = await Promise.all([prisma.bead.findFirst({ where: { material }, select: { id: true } }), prisma.material.findFirst({ where: { beadMaterial: material }, select: { id: true } })]);
  if (!bead && !raw) throw new HttpError(404, "Chưa có hạt nào thuộc chất liệu này.", "NOT_FOUND");
}

const roughnessQuery = z.coerce.number().min(0).max(1);
const brightnessQuery = z.coerce.number().min(0.5).max(1.5);

const rawTexture = express.raw({ type: ["image/webp", "image/png"], limit: TEXTURE_SPEC.maxBytes });

// Byte ảnh vân đã cắt sẵn ở CMS: WebP hoặc PNG, vuông đúng cạnh quy định
function textureFile(body: unknown) {
  if (!Buffer.isBuffer(body) || !body.length) throw new HttpError(400, "Chưa nhận được ảnh. Ảnh cần là WebP hoặc PNG.", "BAD_IMAGE");
  const info = imageInfo(body);
  if (!info) throw new HttpError(400, "File không phải ảnh WebP hoặc PNG hợp lệ.", "BAD_IMAGE");
  if (info.width !== info.height || info.width !== TEXTURE_SPEC.side) throw new HttpError(400, `Ảnh vân cần đúng ${TEXTURE_SPEC.side}×${TEXTURE_SPEC.side} px.`, "BAD_IMAGE_SIZE");
  return { image: new Uint8Array(body), mime: info.mime };
}

const savedInfo = { id: true, material: true, roughness: true, brightness: true, updatedAt: true } as const;

// Thêm một ảnh vân cho chất liệu
adminBraceletRouter.post("/bead-textures/:material", rawTexture, async (req, res) => {
  const material = String(req.params.material);
  await knownMaterial(material);
  const file = textureFile(req.body);
  const roughness = roughnessQuery.parse(req.query.roughness ?? 0.5);
  const brightness = brightnessQuery.parse(req.query.brightness ?? 1);
  if ((await prisma.beadTexture.count({ where: { material } })) >= TEXTURE_SPEC.maxPerMaterial) {
    throw new HttpError(409, `Mỗi chất liệu tối đa ${TEXTURE_SPEC.maxPerMaterial} ảnh vân. Xoá bớt ảnh cũ rồi thêm lại.`, "TOO_MANY_TEXTURES");
  }
  const saved = await prisma.beadTexture.create({ data: { material, ...file, roughness, brightness }, select: savedInfo });
  res.status(201).json({ data: withVersion(saved) });
});

async function findTexture(material: string, id: string) {
  const found = await prisma.beadTexture.findFirst({ where: { id, material }, select: { id: true } });
  if (!found) throw new HttpError(404, "Không tìm thấy ảnh vân này, có thể đã bị xoá.", "NOT_FOUND");
}

// Thay ảnh của một ảnh vân đã có (cắt lại hoặc chụp lại), giữ id và thứ tự. Query độ bóng, độ sáng gửi kèm thì đổi luôn
adminBraceletRouter.put("/bead-textures/:material/:id", rawTexture, async (req, res) => {
  const id = String(req.params.id);
  await findTexture(String(req.params.material), id);
  const file = textureFile(req.body);
  const data = {
    ...file,
    ...(req.query.roughness !== undefined && { roughness: roughnessQuery.parse(req.query.roughness) }),
    ...(req.query.brightness !== undefined && { brightness: brightnessQuery.parse(req.query.brightness) }),
  };
  const saved = await prisma.beadTexture.update({ where: { id }, data, select: savedInfo });
  res.json({ data: withVersion(saved) });
});

// Chỉnh độ bóng, độ sáng tối của một ảnh mà không phải tải lại ảnh
adminBraceletRouter.patch("/bead-textures/:material/:id", async (req, res) => {
  const data = z.object({ roughness: roughnessQuery.optional(), brightness: brightnessQuery.optional() }).parse(req.body);
  await findTexture(String(req.params.material), String(req.params.id));
  const saved = await prisma.beadTexture.update({ where: { id: String(req.params.id) }, data, select: { id: true, roughness: true, brightness: true, updatedAt: true } });
  res.json({ data: withVersion(saved) });
});

adminBraceletRouter.delete("/bead-textures/:material/:id", async (req, res) => {
  await prisma.beadTexture.deleteMany({ where: { id: String(req.params.id), material: String(req.params.material) } });
  res.status(204).end();
});
