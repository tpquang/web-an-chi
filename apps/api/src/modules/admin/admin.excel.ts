import express, { Router } from "express";
import type { StaffContext } from "../../lib/auth.js";
import type { AnyTemplate } from "../../lib/excel/columns.js";
import { IMPORT_MAX_BYTES, runImport } from "../../lib/excel/import.js";
import { categoriesTemplate, productsTemplate } from "../../lib/excel/templates/catalog.js";
import { inboxTemplate, pagesTemplate, postCategoriesTemplate, postsTemplate, quickRepliesTemplate, staffTemplate } from "../../lib/excel/templates/content.js";
import { batchesTemplate, expensesTemplate, giftsTemplate, materialsTemplate, movementsTemplate, packRunsTemplate, suppliersTemplate } from "../../lib/excel/templates/inventory.js";
import { customersTemplate, ordersTemplate } from "../../lib/excel/templates/sales.js";
import { buildWorkbook } from "../../lib/excel/workbook.js";

// ---- Excel nhập, xuất cho mọi mục. Mỗi mục 3 route dưới đúng đoạn đường dẫn của mục để requirePermission xét quyền:
// GET <mục>/export.xlsx (xem), GET <mục>/import-template.xlsx (xem), POST <mục>/import?dryRun=1 (sửa).
// Router này gắn trước router của từng mục, để "export.xlsx" không bị route /:id bắt mất

export const adminExcelRouter = Router();

export const EXCEL_TEMPLATES: AnyTemplate[] = [
  productsTemplate,
  categoriesTemplate,
  materialsTemplate,
  suppliersTemplate,
  batchesTemplate,
  customersTemplate,
  ordersTemplate,
  expensesTemplate,
  postsTemplate,
  postCategoriesTemplate,
  pagesTemplate,
  quickRepliesTemplate,
  movementsTemplate,
  packRunsTemplate,
  giftsTemplate,
  inboxTemplate,
  staffTemplate,
];

const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const today = () => new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);

function send(res: express.Response, file: string, body: Buffer) {
  res.setHeader("content-type", XLSX);
  res.setHeader("content-disposition", `attachment; filename="${file}"`);
  res.setHeader("cache-control", "no-store");
  res.send(body);
}

for (const template of EXCEL_TEMPLATES) {
  adminExcelRouter.get(`/${template.path}/export.xlsx`, async (_req, res) => {
    send(res, `an-chi-${template.fileName}-${today()}.xlsx`, await buildWorkbook(template, await template.load()));
  });
  adminExcelRouter.get(`/${template.path}/import-template.xlsx`, async (_req, res) => {
    send(res, `an-chi-${template.fileName}-mau.xlsx`, await buildWorkbook(template, []));
  });
  if (!template.import) continue;
  adminExcelRouter.post(`/${template.path}/import`, express.raw({ type: () => true, limit: IMPORT_MAX_BYTES }), async (req, res) => {
    const buffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    const dryRun = req.query.dryRun === "1";
    res.json({ data: await runImport(template, buffer, dryRun, { staff: res.locals.staff as StaffContext }) });
  });
}
