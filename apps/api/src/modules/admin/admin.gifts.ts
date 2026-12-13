import { Router } from "express";
import { z } from "zod";
import { MovementType, ProductType, type Prisma } from "../../generated/prisma/client.js";
import type { StaffContext } from "../../lib/auth.js";
import { prisma } from "../../lib/prisma.js";
import { optionalText } from "../../lib/text.js";
import { HttpError } from "../../middleware/errors.js";

// ---- Hàng tặng (Kiểm kho > Hàng tặng, quyền mục inventory)
// Mỗi lần tặng trừ kho từng món, ghi sổ kho GIFT với giá vốn lúc tặng. Tổng giá vốn trừ vào lợi nhuận tháng tặng

export const adminGiftsRouter = Router();

const day = z.iso.date("Ngày tặng dạng năm-tháng-ngày.").transform((value) => new Date(`${value}T12:00:00+07:00`));

const giftInput = z.object({
  recipient: z.string().trim().min(1, "Ghi người nhận hoặc dịp tặng.").max(120),
  note: optionalText,
  givenAt: day.optional(),
  items: z
    .array(
      z.object({
        kind: z.enum(["product", "material"]),
        id: z.string().min(1, "Chọn món tặng."),
        quantity: z.number().int().min(1, "Số lượng ít nhất 1.").max(9999),
      }),
    )
    .min(1, "Thêm ít nhất một món.")
    .max(30)
    .refine((list) => new Set(list.map((i) => `${i.kind}:${i.id}`)).size === list.length, "Mỗi món chỉ thêm một lần, gộp số lượng lại."),
});

const giftInclude = {
  movements: {
    select: { id: true, quantity: true, unitCostVnd: true, material: { select: { id: true, name: true, unit: true } }, product: { select: { id: true, name: true } } },
    orderBy: { id: "asc" },
  },
} as const satisfies Prisma.GiftInclude;

type GiftRow = Prisma.GiftGetPayload<{ include: typeof giftInclude }>;

// Dạng trả về: mỗi món một dòng, số lượng dương
function shape(gift: GiftRow) {
  const { movements, ...rest } = gift;
  return {
    ...rest,
    items: movements.map((m) => ({
      kind: m.material ? ("material" as const) : ("product" as const),
      id: m.material?.id ?? m.product?.id ?? null,
      name: m.material?.name ?? m.product?.name ?? "Hàng đã xoá",
      unit: m.material?.unit ?? null,
      quantity: -m.quantity,
      unitCostVnd: m.unitCostVnd,
      costVnd: Math.round(-m.quantity * m.unitCostVnd),
    })),
  };
}

adminGiftsRouter.post("/gifts", async (req, res) => {
  const input = giftInput.parse(req.body);
  const staff = res.locals.staff as StaffContext;
  const gift = await prisma.$transaction(async (tx) => {
    const created = await tx.gift.create({
      data: { recipient: input.recipient, note: input.note, givenAt: input.givenAt ?? new Date(), costVnd: 0, staffId: staff.id, staffName: staff.name },
    });
    let cost = 0;
    for (const item of input.items) {
      if (item.kind === "material") {
        const material = await tx.material.findUnique({ where: { id: item.id } });
        if (!material) throw new HttpError(404, "Không tìm thấy nguyên liệu đã chọn.", "NOT_FOUND");
        // Trừ có điều kiện để hai lần ghi cùng lúc không làm âm kho
        const { count } = await tx.material.updateMany({ where: { id: material.id, stock: { gte: item.quantity } }, data: { stock: { decrement: item.quantity } } });
        if (count === 0) throw new HttpError(409, `"${material.name}" chỉ còn ${material.stock} ${material.unit} trong kho.`, "NOT_ENOUGH_STOCK");
        await tx.stockMovement.create({ data: { type: MovementType.GIFT, materialId: material.id, quantity: -item.quantity, unitCostVnd: material.avgCostVnd, giftId: created.id, note: `Tặng ${input.recipient}` } });
        cost += item.quantity * material.avgCostVnd;
      } else {
        const product = await tx.product.findUnique({ where: { id: item.id } });
        if (!product) throw new HttpError(404, "Không tìm thấy sản phẩm đã chọn.", "NOT_FOUND");
        if (product.type === ProductType.CUSTOM) throw new HttpError(400, `"${product.name}" không có tồn kho riêng. Tặng từng hạt ở phần nguyên liệu.`, "NO_STOCK_ITEM");
        const { count } = await tx.product.updateMany({ where: { id: product.id, stock: { gte: item.quantity } }, data: { stock: { decrement: item.quantity } } });
        if (count === 0) throw new HttpError(409, `"${product.name}" chỉ còn ${product.stock} trong kho.`, "NOT_ENOUGH_STOCK");
        const unitCost = product.unitCostVnd ?? 0;
        await tx.stockMovement.create({ data: { type: MovementType.GIFT, productId: product.id, quantity: -item.quantity, unitCostVnd: unitCost, giftId: created.id, note: `Tặng ${input.recipient}` } });
        cost += item.quantity * unitCost;
      }
    }
    return tx.gift.update({ where: { id: created.id }, data: { costVnd: Math.round(cost) }, include: giftInclude });
  });
  res.status(201).json({ data: shape(gift) });
});

const listQuery = z.object({ from: z.iso.date().optional(), to: z.iso.date().optional() });

// Danh sách lần tặng (mới nhất trước, tối đa 500) và tổng giá vốn theo tháng trong khoảng lọc
adminGiftsRouter.get("/gifts", async (req, res) => {
  const { from, to } = listQuery.parse(req.query);
  const where: Prisma.GiftWhereInput = {
    givenAt: { ...(from ? { gte: new Date(`${from}T00:00:00+07:00`) } : {}), ...(to ? { lte: new Date(`${to}T23:59:59.999+07:00`) } : {}) },
  };
  const gifts = await prisma.gift.findMany({ where, include: giftInclude, orderBy: [{ givenAt: "desc" }, { createdAt: "desc" }], take: 500 });
  const byMonth = new Map<string, number>();
  for (const g of gifts) {
    const month = new Date(g.givenAt.getTime() + 7 * 3600_000).toISOString().slice(0, 7);
    byMonth.set(month, (byMonth.get(month) ?? 0) + g.costVnd);
  }
  res.json({
    data: gifts.map(shape),
    meta: { totalVnd: gifts.reduce((sum, g) => sum + g.costVnd, 0), byMonth: [...byMonth].map(([month, costVnd]) => ({ month, costVnd })) },
  });
});

// Xoá lần tặng (ghi nhầm): trả lại kho từng món, xoá dòng sổ kho GIFT và lần tặng
adminGiftsRouter.delete("/gifts/:id", async (req, res) => {
  await prisma.$transaction(async (tx) => {
    const gift = await tx.gift.findUniqueOrThrow({ where: { id: req.params.id }, include: { movements: true } });
    for (const m of gift.movements) {
      if (m.materialId) await tx.material.update({ where: { id: m.materialId }, data: { stock: { increment: -m.quantity } } });
      else if (m.productId) await tx.product.update({ where: { id: m.productId }, data: { stock: { increment: -m.quantity } } });
    }
    await tx.stockMovement.deleteMany({ where: { giftId: gift.id } });
    await tx.gift.delete({ where: { id: gift.id } });
  });
  res.status(204).end();
});
