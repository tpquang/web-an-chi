import { Router } from "express";
import { z } from "zod";
import { BatchStatus, MaterialGroup, MaterialKind, MovementType, ProductType, type Prisma } from "../../generated/prisma/client.js";
import { movingAverage } from "../../lib/inventory.js";
import { customBraceletPrice } from "../../lib/pricing.js";
import { prisma } from "../../lib/prisma.js";
import { optionalText, pageQuery } from "../../lib/text.js";
import { HttpError } from "../../middleware/errors.js";
import { modelBody, readGlb } from "../../lib/model-file.js";

export const adminInventoryRouter = Router();

// ---- Nguyên liệu thô

export const materialInput = z
  .object({
    name: z.string().trim().min(2, "Nhập tên nguyên liệu, ví dụ Nụ trầm thô.").max(120),
    kind: z.enum(MaterialKind).default(MaterialKind.GENERAL),
    // Hạt và charm luôn thuộc nhóm vòng hạt
    group: z.enum(MaterialGroup).default(MaterialGroup.PACKAGING),
    unit: z.string().trim().min(1, "Nhập đơn vị, ví dụ viên, cái.").max(20),
    unitsPerKg: z.number().int().positive().nullish().transform((value) => value ?? null),
    beadMaterial: z.string().trim().max(60).nullish().transform((value) => value || null),
    // Lãi trên giá vốn để tự tính giá bán hạt, charm khi nhập kho. Để trống thì giá nhập tay
    markupPct: z.number().min(0).max(1000).nullish().transform((value) => value ?? null),
    note: optionalText,
  })
  .superRefine((value, ctx) => {
    if (value.kind === MaterialKind.BEAD && !value.beadMaterial) ctx.addIssue({ code: "custom", path: ["beadMaterial"], message: "Chọn loại trầm để dùng ảnh vân." });
  })
  // Hạt trầm và charm nhập theo số lượng, chỉ nguyên liệu khác mới quy đổi kg
  .transform((value) => ({
    ...value,
    group: value.kind === MaterialKind.GENERAL ? value.group : MaterialGroup.BEAD,
    unitsPerKg: value.kind === MaterialKind.GENERAL ? value.unitsPerKg : null,
    beadMaterial: value.kind === MaterialKind.BEAD ? value.beadMaterial : null,
  }));

const modelInfo = { select: { fileName: true, size: true, updatedAt: true } } as const;

adminInventoryRouter.get("/materials", async (_req, res) => {
  const [materials, textures] = await Promise.all([
    prisma.material.findMany({ orderBy: [{ group: "asc" }, { name: "asc" }], include: { _count: { select: { components: true } }, model: modelInfo } }),
    prisma.beadTexture.findMany({ select: { id: true, material: true, roughness: true, brightness: true, updatedAt: true } }),
  ]);
  const byMaterial = new Map(textures.map((t) => [t.material, { ...t, version: t.updatedAt.getTime() }]));
  const data = materials.map((m) => ({ ...m, texture: m.beadMaterial ? (byMaterial.get(m.beadMaterial) ?? null) : null }));
  res.json({ data });
});

adminInventoryRouter.post("/materials", async (req, res) => {
  res.status(201).json({ data: await prisma.material.create({ data: materialInput.parse(req.body) }) });
});

adminInventoryRouter.put("/materials/:id", async (req, res) => {
  res.json({ data: await prisma.material.update({ where: { id: req.params.id }, data: materialInput.parse(req.body) }) });
});

// Còn hàng thì phải kiểm kho về 0 trước. Có trong đợt đã nhập kho thì xoá đợt đó trước (trừ lại kho).
// Công thức sản phẩm, dòng của đợt nháp có nguyên liệu này bị xoá theo. Sổ kho giữ lại, mất liên kết
adminInventoryRouter.delete("/materials/:id", async (req, res) => {
  await prisma.$transaction(async (tx) => {
    const material = await tx.material.findUniqueOrThrow({ where: { id: req.params.id } });
    if (material.stock !== 0) {
      throw new HttpError(409, `"${material.name}" còn ${material.stock} ${material.unit} trong kho. Kiểm kho về 0 (ghi hao hụt hoặc tặng) rồi mới xoá.`, "HAS_STOCK");
    }
    const received = await tx.purchaseBatch.findMany({
      where: { status: BatchStatus.RECEIVED, OR: [{ lines: { some: { materialId: material.id } } }, { writeOffs: { some: { materialId: material.id } } }] },
      select: { name: true },
    });
    if (received.length > 0) {
      throw new HttpError(409, `"${material.name}" có trong đợt đã nhập kho: ${received.map((b) => b.name).join(", ")}. Xoá các đợt đó trước.`, "IN_USE");
    }
    await tx.productComponent.deleteMany({ where: { materialId: material.id } });
    await tx.purchaseLine.deleteMany({ where: { materialId: material.id } });
    await tx.batchWriteOff.deleteMany({ where: { materialId: material.id } });
    await tx.material.delete({ where: { id: material.id } });
  });
  res.status(204).end();
});

adminInventoryRouter.get("/materials/:id/model", async (req, res) => {
  const model = await prisma.materialModel.findUnique({ where: { materialId: req.params.id } });
  if (!model) throw new HttpError(404, "Charm chưa có file 3D.", "NOT_FOUND");
  res.type("model/gltf-binary").setHeader("cache-control", "private, no-cache").send(Buffer.from(model.data));
});

adminInventoryRouter.put(
  "/materials/:id/model",
  modelBody,
  async (req, res) => {
    const material = await prisma.material.findUniqueOrThrow({ where: { id: String(req.params.id) }, select: { id: true, kind: true } });
    if (material.kind !== MaterialKind.CHARM) throw new HttpError(400, "Chỉ charm mới tải được file 3D.", "NOT_CHARM");
    const file = readGlb(req.body, req.query.name, "charm.glb");
    const saved = await prisma.materialModel.upsert({
      where: { materialId: material.id },
      update: file,
      create: { materialId: material.id, ...file },
      ...modelInfo,
    });
    res.json({ data: saved });
  },
);

adminInventoryRouter.delete("/materials/:id/model", async (req, res) => {
  await prisma.materialModel.deleteMany({ where: { materialId: req.params.id } });
  res.status(204).end();
});

// Hao hụt trong kho (móp, ẩm, tiêu huỷ) hoặc điều chỉnh sau kiểm kê
const adjustInput = z.object({
  type: z.enum([MovementType.WRITE_OFF, MovementType.ADJUST]),
  quantity: z.number().int().refine((v) => v !== 0, "Số lượng phải khác 0."),
  reason: z.string().trim().min(1, "Ghi lý do, ví dụ móp méo, kiểm kê."),
});

function parseAdjust(body: unknown) {
  const input = adjustInput.parse(body);
  if (input.type === MovementType.WRITE_OFF && input.quantity > 0) input.quantity = -input.quantity;
  return input;
}

adminInventoryRouter.post("/materials/:id/adjust", async (req, res) => {
  const { type, quantity, reason } = parseAdjust(req.body);
  const data = await prisma.$transaction(async (tx) => {
    const material = await tx.material.findUniqueOrThrow({ where: { id: req.params.id } });
    if (material.stock + quantity < 0) throw new HttpError(409, `Kho chỉ còn ${material.stock} ${material.unit}.`, "NOT_ENOUGH_STOCK");
    await tx.stockMovement.create({ data: { type, materialId: material.id, quantity, unitCostVnd: material.avgCostVnd, note: reason } });
    return tx.material.update({ where: { id: material.id }, data: { stock: { increment: quantity } } });
  });
  res.json({ data });
});

adminInventoryRouter.post("/products/:id/adjust", async (req, res) => {
  const { type, quantity, reason } = parseAdjust(req.body);
  const data = await prisma.$transaction(async (tx) => {
    const product = await tx.product.findUniqueOrThrow({ where: { id: req.params.id } });
    if (product.stock + quantity < 0) throw new HttpError(409, `Kho chỉ còn ${product.stock} sản phẩm.`, "NOT_ENOUGH_STOCK");
    await tx.stockMovement.create({ data: { type, productId: product.id, quantity, unitCostVnd: product.unitCostVnd ?? 0, note: reason } });
    return tx.product.update({ where: { id: product.id }, data: { stock: { increment: quantity } } });
  });
  res.json({ data });
});

// ---- Công thức đóng gói (sản phẩm nhóm)

const componentsInput = z.object({
  components: z
    .array(z.object({ materialId: z.string().min(1, "Chọn nguyên liệu."), quantity: z.number().int().positive("Số lượng phải lớn hơn 0.") }))
    .max(20)
    .refine((list) => new Set(list.map((c) => c.materialId)).size === list.length, "Mỗi nguyên liệu chỉ thêm một lần."),
});

adminInventoryRouter.put("/products/:id/components", async (req, res) => {
  const { components } = componentsInput.parse(req.body);
  await prisma.$transaction([
    prisma.productComponent.deleteMany({ where: { productId: req.params.id } }),
    prisma.productComponent.createMany({ data: components.map((c, position) => ({ ...c, position, productId: req.params.id })) }),
  ]);
  res.json({ data: { ok: true } });
});

// Mọi sản phẩm có công thức, kèm số có thể đóng thêm từ tồn kho hiện tại và giá vốn theo bình quân
adminInventoryRouter.get("/recipes", async (_req, res) => {
  const products = await prisma.product.findMany({
    where: { components: { some: {} } },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      type: true,
      priceVnd: true,
      stock: true,
      unitCostVnd: true,
      components: { orderBy: { position: "asc" }, select: { quantity: true, material: { select: { id: true, name: true, unit: true, stock: true, avgCostVnd: true, beads: { select: { priceVnd: true }, take: 1 } } } } },
    },
  });
  const data = products.map((p) => ({
    ...p,
    canPack: Math.min(...p.components.map((c) => Math.floor(c.material.stock / c.quantity))),
    materialCostVnd: p.components.reduce((sum, c) => sum + c.quantity * c.material.avgCostVnd, 0),
    // Vòng xâu hạt: giá theo bảng giá hạt, bán thẳng từ hạt nên canPack là số vòng còn bán được
    customPriceVnd: p.type === ProductType.CUSTOM ? customBraceletPrice(p.components) : null,
  }));
  res.json({ data });
});

adminInventoryRouter.get("/products/:id/components", async (req, res) => {
  const data = await prisma.productComponent.findMany({ where: { productId: req.params.id }, orderBy: { position: "asc" } });
  res.json({ data });
});

// ---- Đóng gói: trừ nguyên liệu, cộng thành phẩm

const packInput = z.object({
  productId: z.string().min(1, "Chọn sản phẩm."),
  quantity: z.number().int().positive("Số lượng phải lớn hơn 0.").max(100_000),
  note: optionalText,
});

adminInventoryRouter.post("/pack", async (req, res) => {
  const { productId, quantity, note } = packInput.parse(req.body);
  const data = await prisma.$transaction(async (tx) => {
    const product = await tx.product.findUniqueOrThrow({ where: { id: productId }, include: { components: { include: { material: true } } } });
    if (product.components.length === 0) throw new HttpError(400, "Sản phẩm chưa có công thức đóng gói.", "NO_RECIPE");
    if (product.type === ProductType.CUSTOM) throw new HttpError(400, "Vòng xâu hạt bán thẳng từ hạt trong kho, không cần đóng gói.", "CUSTOM_NO_PACK");

    let unitCostVnd = 0;
    for (const c of product.components) {
      const need = c.quantity * quantity;
      // Trừ có điều kiện để hai lần đóng gói cùng lúc không làm kho âm
      const { count } = await tx.material.updateMany({ where: { id: c.materialId, stock: { gte: need } }, data: { stock: { decrement: need } } });
      if (count === 0) throw new HttpError(409, `Không đủ ${c.material.name}: cần ${need} ${c.material.unit}, kho còn ${c.material.stock}.`, "NOT_ENOUGH_STOCK");
      unitCostVnd += c.quantity * c.material.avgCostVnd;
    }
    // Thành phẩm tính tiền tới đồng; nguyên liệu giữ số lẻ vì một viên hạt có thể chỉ vài chục đồng
    unitCostVnd = Math.round(unitCostVnd);

    const run = await tx.packRun.create({ data: { productId, quantity, unitCostVnd, note } });
    await tx.stockMovement.createMany({
      data: [
        ...product.components.map((c) => ({
          type: MovementType.PACK_CONSUME,
          materialId: c.materialId,
          quantity: -c.quantity * quantity,
          unitCostVnd: c.material.avgCostVnd,
          packRunId: run.id,
          note: `Đóng ${quantity} ${product.name}`,
        })),
        { type: MovementType.PACK_PRODUCE, productId, quantity, unitCostVnd, packRunId: run.id, note },
      ],
    });
    // Hàng tồn cũ chưa có giá vốn thì coi như cùng giá với lần đóng này
    const avg = Math.round(movingAverage(product.stock, product.unitCostVnd ?? unitCostVnd, quantity, unitCostVnd));
    await tx.product.update({ where: { id: productId }, data: { stock: { increment: quantity }, unitCostVnd: avg } });
    return run;
  });
  res.status(201).json({ data });
});

// Lần đóng đã hoàn tác có thêm dòng PACK_PRODUCE số âm cùng packRunId
const UNDONE = { type: MovementType.PACK_PRODUCE, quantity: { lt: 0 } } as const;

adminInventoryRouter.get("/pack-runs", async (_req, res) => {
  const runs = await prisma.packRun.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { product: { select: { name: true } }, movements: { where: UNDONE, select: { createdAt: true }, take: 1 } },
  });
  const data = runs.map(({ movements, ...run }) => ({ ...run, undoneAt: movements[0]?.createdAt ?? null }));
  res.json({ data });
});

// Hoàn tác một lần đóng nhầm: trả nguyên liệu về kho theo đúng giá vốn lúc đóng, trừ thành phẩm.
// Thành phẩm đã bán bớt, còn ít hơn số đã đóng thì không hoàn tác được
adminInventoryRouter.post("/pack-runs/:id/undo", async (req, res) => {
  const data = await prisma.$transaction(async (tx) => {
    const run = await tx.packRun.findUniqueOrThrow({
      where: { id: req.params.id },
      include: { product: true, movements: { where: { type: MovementType.PACK_CONSUME, quantity: { lt: 0 } }, include: { material: true } } },
    });
    if (await tx.stockMovement.count({ where: { packRunId: run.id, ...UNDONE } })) throw new HttpError(409, "Lần đóng gói này đã hoàn tác rồi.", "ALREADY_UNDONE");
    const { count } = await tx.product.updateMany({ where: { id: run.productId, stock: { gte: run.quantity } }, data: { stock: { decrement: run.quantity } } });
    if (count === 0) {
      throw new HttpError(409, `${run.product.name} chỉ còn ${run.product.stock}, ít hơn ${run.quantity} đã đóng. Dùng Hao hụt hoặc Kiểm kho để chỉnh.`, "NOT_ENOUGH_STOCK");
    }
    // Giá vốn bình quân của phần thành phẩm còn lại sau khi rút lô này ra
    const left = run.product.stock - run.quantity;
    const productCost = left > 0 ? Math.max(0, Math.round((run.product.stock * (run.product.unitCostVnd ?? 0) - run.quantity * run.unitCostVnd) / left)) : run.product.unitCostVnd;
    await tx.product.update({ where: { id: run.productId }, data: { unitCostVnd: productCost } });
    const note = `Hoàn tác đóng ${run.quantity} ${run.product.name}`;
    for (const m of run.movements) {
      if (!m.material) continue;
      const back = -m.quantity;
      const avgCostVnd = movingAverage(m.material.stock, m.material.avgCostVnd, back, m.unitCostVnd);
      await tx.material.update({ where: { id: m.material.id }, data: { stock: { increment: back }, avgCostVnd } });
      await tx.stockMovement.create({ data: { type: MovementType.PACK_CONSUME, materialId: m.material.id, quantity: back, unitCostVnd: m.unitCostVnd, packRunId: run.id, note } });
    }
    await tx.stockMovement.create({ data: { type: MovementType.PACK_PRODUCE, productId: run.productId, quantity: -run.quantity, unitCostVnd: run.unitCostVnd, packRunId: run.id, note } });
    return { ...run, movements: undefined, undoneAt: new Date() };
  });
  res.json({ data });
});

// ---- Sổ kho

const movementQuery = z.object({ ...pageQuery, materialId: z.string().optional(), productId: z.string().optional(), type: z.enum(MovementType).optional() });

adminInventoryRouter.get("/movements", async (req, res) => {
  const { page, limit, materialId, productId, type } = movementQuery.parse(req.query);
  const where: Prisma.StockMovementWhereInput = {
    ...(materialId ? { materialId } : {}),
    ...(productId ? { productId } : {}),
    ...(type ? { type } : {}),
  };
  const [data, total] = await prisma.$transaction([
    prisma.stockMovement.findMany({
      where,
      include: { material: { select: { name: true, unit: true } }, product: { select: { name: true } }, batch: { select: { id: true, name: true } } },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.stockMovement.count({ where }),
  ]);
  res.json({ data, meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } });
});

// Dòng ghi tay (điều chỉnh, hao hụt, tặng) xoá được, kho trả ngược số lượng. Dòng do đơn, đợt nhập, đóng gói sinh ra
// thì sửa ở nơi gốc để số liệu hai bên khớp
export const MANUAL_MOVEMENTS: MovementType[] = [MovementType.ADJUST, MovementType.WRITE_OFF];

adminInventoryRouter.delete("/movements/:id", async (req, res) => {
  await prisma.$transaction(async (tx) => {
    const movement = await tx.stockMovement.findUniqueOrThrow({ where: { id: req.params.id } });
    if (movement.orderId) throw new HttpError(409, "Dòng này do đơn hàng sinh ra. Huỷ hoặc xoá đơn để trả kho.", "SYSTEM_MOVEMENT");
    if (movement.batchId) throw new HttpError(409, "Dòng này do đợt nhập sinh ra. Xoá đợt nhập để trừ lại kho.", "SYSTEM_MOVEMENT");
    if (movement.packRunId) throw new HttpError(409, "Dòng này do lần đóng gói sinh ra, không xoá riêng được.", "SYSTEM_MOVEMENT");
    if (movement.giftId) throw new HttpError(409, "Dòng này thuộc một lần tặng. Xoá lần tặng ở Kiểm kho > Hàng tặng.", "SYSTEM_MOVEMENT");
    if (!MANUAL_MOVEMENTS.includes(movement.type)) throw new HttpError(409, "Chỉ xoá được dòng ghi tay (điều chỉnh, hao hụt).", "SYSTEM_MOVEMENT");
    const undo = -movement.quantity;
    if (movement.materialId) {
      const material = await tx.material.findUniqueOrThrow({ where: { id: movement.materialId } });
      if (material.stock + undo < 0) throw new HttpError(409, `"${material.name}" chỉ còn ${material.stock} ${material.unit}, không trừ lại ${-undo} được.`, "NOT_ENOUGH_STOCK");
      await tx.material.update({ where: { id: material.id }, data: { stock: { increment: undo } } });
    } else if (movement.productId) {
      const product = await tx.product.findUniqueOrThrow({ where: { id: movement.productId } });
      if (product.stock + undo < 0) throw new HttpError(409, `"${product.name}" chỉ còn ${product.stock}, không trừ lại ${-undo} được.`, "NOT_ENOUGH_STOCK");
      await tx.product.update({ where: { id: product.id }, data: { stock: { increment: undo } } });
    }
    await tx.stockMovement.delete({ where: { id: movement.id } });
  });
  res.status(204).end();
});
