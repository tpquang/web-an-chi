import ExcelJS from "exceljs";
import type { AnyTemplate, Column } from "./columns.js";

const DATA_SHEET = "Dữ liệu";
const GUIDE_SHEET = "Hướng dẫn";
// Số dòng gắn ô chọn sẵn giá trị khi file rỗng (file mẫu)
const VALIDATION_ROWS = 500;
const HEADER_FILL = "FFF1E8DC";

const TYPE_LABEL: Record<Column<unknown>["type"], string> = {
  text: "Chữ",
  int: "Số nguyên",
  number: "Số",
  bool: "Có / Không",
  date: "Ngày (ngày/tháng/năm)",
  datetime: "Ngày giờ",
  enum: "Chọn trong danh sách",
};

// Dựng file .xlsx: sheet "Dữ liệu" (dòng tiêu đề cố định, ô chọn sẵn cho cột liệt kê) và sheet "Hướng dẫn"
export async function buildWorkbook(template: AnyTemplate, rows: unknown[]) {
  const book = new ExcelJS.Workbook();
  book.creator = "Trầm Hương An Chi";
  const sheet = book.addWorksheet(DATA_SHEET, { views: [{ state: "frozen", ySplit: 1 }] });
  const columns: Column<unknown>[] = template.columns;
  sheet.columns = columns.map((c) => ({ header: c.header, key: c.key, width: c.width ?? Math.max(12, Math.min(40, c.header.length + 4)) }));

  const header = sheet.getRow(1);
  header.font = { bold: true };
  header.alignment = { vertical: "middle", wrapText: true };
  header.height = 30;
  columns.forEach((c, i) => {
    const cell = header.getCell(i + 1);
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: HEADER_FILL } };
    const notes = [c.required && !c.exportOnly ? "Bắt buộc." : null, c.exportOnly ? "Chỉ xuất, bỏ qua khi nhập." : null, c.note ?? null].filter(Boolean);
    if (notes.length) cell.note = notes.join(" ");
  });

  for (const row of rows) {
    sheet.addRow(Object.fromEntries(columns.map((c) => [c.key, display(c, c.value(row))])));
  }

  const last = Math.max(rows.length + 1, VALIDATION_ROWS);
  columns.forEach((c, i) => {
    const list = c.type === "enum" ? Object.values(c.options ?? {}) : c.type === "bool" ? ["Có", "Không"] : null;
    const format = c.type === "date" ? "dd/mm/yyyy" : c.type === "datetime" ? "dd/mm/yyyy hh:mm" : c.type === "int" ? "#,##0" : null;
    for (let r = 2; r <= last; r++) {
      const cell = sheet.getRow(r).getCell(i + 1);
      if (format) cell.numFmt = format;
      if (list && !c.exportOnly) cell.dataValidation = { type: "list", allowBlank: !c.required, formulae: [`"${list.join(",")}"`] };
    }
  });
  if (rows.length > 0) sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columns.length } };

  addGuide(book, template);
  return Buffer.from(await book.xlsx.writeBuffer());
}

function display(column: Column<unknown>, value: unknown) {
  if (value === null || value === undefined) return null;
  if (column.type === "bool") return value ? "Có" : "Không";
  if (column.type === "enum") return column.options?.[String(value)] ?? String(value);
  return value;
}

function addGuide(book: ExcelJS.Workbook, template: AnyTemplate) {
  const guide = book.addWorksheet(GUIDE_SHEET);
  guide.columns = [{ width: 32 }, { width: 12 }, { width: 22 }, { width: 80 }];
  const intro = template.import
    ? [
        `Nhập ${template.title}: ${template.import.guide}`,
        "Điền ở sheet \"Dữ liệu\", giữ nguyên dòng tiêu đề. Cột có ghi \"Chỉ xuất\" được bỏ qua khi nhập.",
        "Dòng trùng với dữ liệu đã có hoặc trùng nhau trong file sẽ báo lỗi. Còn một lỗi thì không nhập dòng nào.",
        "Tối đa 2.000 dòng, file tối đa 5 MB.",
      ]
    : [`${template.title}: chỉ xuất được, không nhập từ Excel vì số liệu do hệ thống sinh ra.`];
  for (const line of intro) guide.addRow([line]).font = { italic: true };
  guide.addRow([]);
  const head = guide.addRow(["Cột", "Bắt buộc", "Kiểu", "Giá trị hợp lệ, ghi chú"]);
  head.font = { bold: true };
  for (const c of template.columns as Column<unknown>[]) {
    const values = c.type === "enum" ? Object.values(c.options ?? {}).join(", ") : "";
    const note = [c.exportOnly ? "Chỉ xuất." : "", values, c.note ?? ""].filter(Boolean).join(" ");
    guide.addRow([c.header, c.required && !c.exportOnly ? "Có" : "", TYPE_LABEL[c.type], note]).alignment = { wrapText: true, vertical: "top" };
  }
}

// Đọc sheet "Dữ liệu" (hoặc sheet đầu): trả tiêu đề và giá trị thô từng dòng có dữ liệu
export async function readSheet(buffer: Buffer) {
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(buffer as unknown as ArrayBuffer);
  const sheet = book.getWorksheet(DATA_SHEET) ?? book.worksheets[0];
  if (!sheet) return null;
  const headers: string[] = [];
  sheet.getRow(1).eachCell({ includeEmpty: true }, (cell, col) => {
    headers[col - 1] = String(cell.text ?? "").trim();
  });
  const rows: { row: number; cells: unknown[] }[] = [];
  sheet.eachRow({ includeEmpty: false }, (row, number) => {
    if (number === 1) return;
    const cells = headers.map((_, i) => row.getCell(i + 1).value);
    if (cells.some((v) => v !== null && v !== undefined && String(v).trim() !== "")) rows.push({ row: number, cells });
  });
  return { headers, rows };
}
