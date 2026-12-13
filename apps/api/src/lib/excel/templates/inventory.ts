import { batchInput, children } from "../../../modules/admin/admin.business.js";
import { expenseInput } from "../../../modules/admin/admin.finance.js";
import { materialInput } from "../../../modules/admin/admin.inventory.js";
import { supplierInput } from "../../../modules/admin/admin.suppliers.js";
import { HttpError } from "../../../middleware/errors.js";
import { prisma } from "../../prisma.js";
import { CellError, defineTemplate, excelDate, excelDateTime } from "../columns.js";
import { batchStatusLabel, materialGroupLabel, materialKindLabel, movementTypeLabel } from "../labels.js";

// ---- Nguyên liệu (gồm hạt trầm, charm)
const loadMaterials = () => prisma.material.findMany({ orderBy: [{ group: "asc" }, { name: "asc" }] });
type MaterialRow = Awaited<ReturnType<typeof loadMaterials>>[number];

export const materialsTemplate = defineTemplate({
  path: "materials",
  fileName: "nguyen-lieu",
  title: "nguyên liệu, hạt, charm",
  columns: [
    { key: "name", header: "Tên nguyên liệu", type: "text", required: true, width: 30, value: (m: MaterialRow) => m.name },
    { key: "kind", header: "Loại", type: "enum", options: materialKindLabel, note: "Bỏ trống là Nguyên liệu khác.", value: (m) => m.kind },
    { key: "group", header: "Nhóm", type: "enum", options: materialGroupLabel, note: "Hạt trầm, charm luôn thuộc Vòng hạt.", value: (m) => m.group },
    { key: "unit", header: "Đơn vị", type: "text", required: true, value: (m) => m.unit },
    { key: "unitsPerKg", header: "Số đơn vị mỗi kg", type: "int", value: (m) => m.unitsPerKg },
    { key: "beadMaterial", header: "Loại trầm của hạt", type: "text", note: "Bắt buộc với Hạt trầm.", value: (m) => m.beadMaterial },
    { key: "markupPct", header: "% lãi trên giá vốn", type: "number", value: (m) => m.markupPct },
    { key: "note", header: "Ghi chú", type: "text", width: 36, value: (m) => m.note },
    { key: "stock", header: "Tồn kho", type: "int", exportOnly: true, note: "Đổi tồn kho qua đợt nhập hoặc Kiểm kho.", value: (m) => m.stock },
    { key: "avgCostVnd", header: "Giá vốn bình quân", type: "int", exportOnly: true, value: (m) => Math.round(m.avgCostVnd) },
  ],
  load: loadMaterials,
  import: {
    guide: "mỗi dòng tạo một nguyên liệu mới, tồn kho bằng 0 (nhập kho qua đợt nhập). Khoá trùng là tên.",
    keyColumn: "name",
    toInput: ([v]) => v,
    schema: materialInput,
    key: (input) => input.name.toLowerCase(),
    existing: async (names) => new Set((await prisma.material.findMany({ select: { name: true } })).map((m) => m.name.toLowerCase()).filter((n) => names.includes(n))),
    duplicateMessage: "Đã có nguyên liệu cùng tên.",
    create: (tx, input) => tx.material.create({ data: input }),
  },
});

// ---- Nhà cung cấp
const loadSuppliers = () => prisma.supplier.findMany({ include: { _count: { select: { batches: true } } }, orderBy: { name: "asc" } });
type SupplierRow = Awaited<ReturnType<typeof loadSuppliers>>[number];

export const suppliersTemplate = defineTemplate({
  path: "suppliers",
  fileName: "nha-cung-cap",
  title: "nhà cung cấp",
  columns: [
    { key: "name", header: "Tên nhà cung cấp", type: "text", required: true, width: 30, value: (s: SupplierRow) => s.name },
    { key: "phone", header: "Số điện thoại", type: "text", value: (s) => s.phone },
    { key: "code", header: "Mã giới thiệu", type: "text", note: "Bỏ trống thì hệ thống tự tạo.", value: (s) => s.code },
    { key: "active", header: "Đang hợp tác", type: "bool", value: (s) => s.active },
    { key: "note", header: "Ghi chú", type: "text", width: 36, value: (s) => s.note },
    { key: "batches", header: "Số đợt nhập", type: "int", exportOnly: true, value: (s) => s._count.batches },
  ],
  load: loadSuppliers,
  import: {
    guide: "mỗi dòng tạo một nhà cung cấp. Khoá trùng là tên; mã giới thiệu trùng cũng báo lỗi khi nhập.",
    keyColumn: "name",
    toInput: ([v]) => v,
    schema: supplierInput,
    key: (input) => input.name.toLowerCase(),
    existing: async (names) => new Set((await prisma.supplier.findMany({ select: { name: true } })).map((s) => s.name.toLowerCase()).filter((n) => names.includes(n))),
    duplicateMessage: "Đã có nhà cung cấp cùng tên.",
    create: async (tx, input) => {
      if (await tx.supplier.findUnique({ where: { code: input.code } })) throw new HttpError(409, "Mã giới thiệu đã dùng cho nhà cung cấp khác.", "DUPLICATE_CODE");
      return tx.supplier.create({ data: input });
    },
  },
});

// ---- Đợt nhập: mỗi dòng một nguyên liệu, gom theo tên đợt. Nhập tạo đợt chưa nhập kho
const loadBatchLines = async () => {
  const batches = await prisma.purchaseBatch.findMany({
    include: { supplier: { select: { name: true } }, lines: { include: { material: { select: { name: true, unit: true } } }, orderBy: { position: "asc" } } },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  return batches.flatMap((b) => (b.lines.length ? b.lines : [null]).map((line) => ({ batch: b, line })));
};
type BatchLineRow = Awaited<ReturnType<typeof loadBatchLines>>[number];

export const batchesTemplate = defineTemplate({
  path: "batches",
  fileName: "dot-nhap",
  title: "đợt nhập hàng",
  columns: [
    { key: "batch", header: "Tên đợt", type: "text", required: true, width: 28, note: "Các dòng cùng tên đợt gom thành một đợt.", value: (r: BatchLineRow) => r.batch.name },
    { key: "supplier", header: "Nhà cung cấp", type: "text", note: "Tên nhà cung cấp đã có, hoặc bỏ trống.", value: (r) => r.batch.supplier?.name },
    { key: "orderedAt", header: "Ngày đặt", type: "date", value: (r) => excelDate(r.batch.orderedAt) },
    { key: "status", header: "Trạng thái", type: "enum", options: batchStatusLabel, note: "Nhập chỉ nhận Đang tính, Đã đặt hàng. Nhập kho làm ở CMS.", value: (r) => r.batch.status },
    { key: "material", header: "Nguyên liệu", type: "text", required: true, width: 28, note: "Tên nguyên liệu đã có.", value: (r) => r.line?.material.name },
    { key: "quantity", header: "Số lượng", type: "int", required: true, value: (r) => r.line?.quantity },
    { key: "totalCostVnd", header: "Thành tiền", type: "int", required: true, value: (r) => r.line?.totalCostVnd },
    { key: "note", header: "Ghi chú đợt", type: "text", width: 36, value: (r) => r.batch.note },
    { key: "receivedAt", header: "Ngày nhận", type: "date", exportOnly: true, value: (r) => excelDate(r.batch.receivedAt) },
  ],
  load: loadBatchLines,
  import: {
    guide: "các dòng cùng Tên đợt thành một đợt nhập chưa nhập kho, mỗi dòng một nguyên liệu. Khoá trùng là tên đợt.",
    groupBy: "batch",
    keyColumn: "batch",
    prepare: async () => ({
      materials: new Map((await prisma.material.findMany({ select: { id: true, name: true } })).map((m) => [m.name.toLowerCase(), m.id])),
      suppliers: new Map((await prisma.supplier.findMany({ select: { id: true, name: true } })).map((s) => [s.name.toLowerCase(), s.id])),
    }),
    toInput: (rows, { materials, suppliers }: { materials: Map<string, string>; suppliers: Map<string, string> }) => {
      const [first] = rows;
      const supplierId = first.supplier ? suppliers.get(String(first.supplier).toLowerCase()) : null;
      if (first.supplier && !supplierId) throw new CellError("supplier", `Không có nhà cung cấp "${first.supplier}".`);
      if (first.status === "RECEIVED") throw new CellError("status", "Đợt nhập từ Excel chưa nhập kho được. Chọn Đang tính hoặc Đã đặt hàng.");
      return {
        name: first.batch,
        supplierId,
        orderedAt: first.orderedAt,
        status: first.status ?? "ORDERED",
        note: first.note,
        lines: rows.map((r, i) => {
          const materialId = materials.get(String(r.material).toLowerCase());
          if (!materialId) throw new CellError("material", `Không có nguyên liệu "${r.material}".`, i);
          return { materialId, quantity: r.quantity, totalCostVnd: r.totalCostVnd };
        }),
      };
    },
    schema: batchInput,
    key: (input) => input.name.toLowerCase(),
    existing: async (names) => new Set((await prisma.purchaseBatch.findMany({ select: { name: true } })).map((b) => b.name.toLowerCase()).filter((n) => names.includes(n))),
    duplicateMessage: "Đã có đợt nhập cùng tên.",
    create: (tx, input) => {
      const { batch, lines, extras, writeOffs, plans } = children(input);
      return tx.purchaseBatch.create({ data: { ...batch, lines: { create: lines }, extras: { create: extras }, writeOffs: { create: writeOffs }, plans: { create: plans } } });
    },
  },
});

// ---- Chi phí phát sinh
const loadExpenses = () => prisma.expense.findMany({ orderBy: [{ spentAt: "asc" }, { id: "asc" }] });
type ExpenseRow = Awaited<ReturnType<typeof loadExpenses>>[number];
const expenseKey = (e: { spentAt: Date; category: string; amountVnd: number; note: string | null }) =>
  [excelDate(e.spentAt)?.toISOString().slice(0, 10), e.category.toLowerCase(), e.amountVnd, (e.note ?? "").toLowerCase()].join("|");

export const expensesTemplate = defineTemplate({
  path: "expenses",
  fileName: "chi-phi",
  title: "chi phí phát sinh",
  columns: [
    { key: "spentAt", header: "Ngày", type: "date", required: true, value: (e: ExpenseRow) => excelDate(e.spentAt) },
    { key: "category", header: "Nhóm chi phí", type: "text", required: true, width: 24, value: (e) => e.category },
    { key: "amountVnd", header: "Số tiền", type: "int", required: true, value: (e) => e.amountVnd },
    { key: "note", header: "Ghi chú", type: "text", width: 40, value: (e) => e.note },
  ],
  load: loadExpenses,
  import: {
    guide: "mỗi dòng một khoản chi. Trùng khi cùng ngày, nhóm, số tiền và ghi chú.",
    keyColumn: "amountVnd",
    toInput: ([v]) => v,
    schema: expenseInput,
    key: expenseKey,
    existing: async (keys) => new Set((await prisma.expense.findMany()).map(expenseKey).filter((k) => keys.includes(k))),
    duplicateMessage: "Đã có khoản chi giống hệt (ngày, nhóm, số tiền, ghi chú).",
    create: (tx, input) => tx.expense.create({ data: input }),
  },
});

// ---- Chỉ xuất: sổ kho, đóng gói, hàng tặng
const loadMovements = () =>
  prisma.stockMovement.findMany({
    include: { material: { select: { name: true, unit: true } }, product: { select: { name: true } }, batch: { select: { name: true } } },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
type MovementRow = Awaited<ReturnType<typeof loadMovements>>[number];

export const movementsTemplate = defineTemplate({
  path: "movements",
  fileName: "so-kho",
  title: "sổ kho",
  columns: [
    { key: "createdAt", header: "Thời gian", type: "datetime", value: (m: MovementRow) => excelDateTime(m.createdAt) },
    { key: "type", header: "Loại", type: "enum", options: movementTypeLabel, value: (m) => m.type },
    { key: "item", header: "Hàng", type: "text", width: 30, value: (m) => m.material?.name ?? m.product?.name ?? "Đã xoá" },
    { key: "kind", header: "Nhóm", type: "text", value: (m) => (m.product ? "Thành phẩm" : "Nguyên liệu") },
    { key: "quantity", header: "Số lượng", type: "int", value: (m) => m.quantity },
    { key: "unit", header: "Đơn vị", type: "text", value: (m) => m.material?.unit ?? "sp" },
    { key: "unitCostVnd", header: "Đơn giá vốn", type: "int", value: (m) => Math.round(m.unitCostVnd) },
    { key: "batch", header: "Đợt nhập", type: "text", value: (m) => m.batch?.name },
    { key: "note", header: "Ghi chú", type: "text", width: 40, value: (m) => m.note },
  ],
  load: loadMovements,
});

const loadPackRuns = () => prisma.packRun.findMany({ include: { product: { select: { name: true } } }, orderBy: [{ createdAt: "asc" }, { id: "asc" }] });
type PackRow = Awaited<ReturnType<typeof loadPackRuns>>[number];

export const packRunsTemplate = defineTemplate({
  path: "pack-runs",
  fileName: "dong-goi",
  title: "lịch sử đóng gói",
  columns: [
    { key: "createdAt", header: "Thời gian", type: "datetime", value: (p: PackRow) => excelDateTime(p.createdAt) },
    { key: "product", header: "Sản phẩm", type: "text", width: 30, value: (p) => p.product.name },
    { key: "quantity", header: "Số lượng", type: "int", value: (p) => p.quantity },
    { key: "unitCostVnd", header: "Giá vốn mỗi sản phẩm", type: "int", value: (p) => Math.round(p.unitCostVnd) },
    { key: "note", header: "Ghi chú", type: "text", width: 40, value: (p) => p.note },
  ],
  load: loadPackRuns,
});

const loadGiftLines = async () => {
  const gifts = await prisma.gift.findMany({
    include: { movements: { include: { material: { select: { name: true, unit: true } }, product: { select: { name: true } } } } },
    orderBy: [{ givenAt: "asc" }, { id: "asc" }],
  });
  return gifts.flatMap((gift) => gift.movements.map((m) => ({ gift, m })));
};
type GiftRow = Awaited<ReturnType<typeof loadGiftLines>>[number];

export const giftsTemplate = defineTemplate({
  path: "gifts",
  fileName: "hang-tang",
  title: "hàng tặng",
  columns: [
    { key: "givenAt", header: "Ngày tặng", type: "date", value: (r: GiftRow) => excelDate(r.gift.givenAt) },
    { key: "recipient", header: "Người nhận, dịp", type: "text", width: 30, value: (r) => r.gift.recipient },
    { key: "item", header: "Món", type: "text", width: 30, value: (r) => r.m.material?.name ?? r.m.product?.name ?? "Đã xoá" },
    { key: "quantity", header: "Số lượng", type: "int", value: (r) => -r.m.quantity },
    { key: "unitCostVnd", header: "Giá vốn", type: "int", value: (r) => Math.round(r.m.unitCostVnd) },
    { key: "costVnd", header: "Chi phí", type: "int", value: (r) => Math.round(-r.m.quantity * r.m.unitCostVnd) },
    { key: "note", header: "Ghi chú", type: "text", width: 30, value: (r) => r.gift.note },
    { key: "staffName", header: "Người ghi", type: "text", value: (r) => r.gift.staffName },
  ],
  load: loadGiftLines,
});
