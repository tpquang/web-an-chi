import { HttpError } from "../../middleware/errors.js";
import { prisma } from "../prisma.js";
import { CellError, readCell, type AnyTemplate, type Column, type ImportContext, type ImportError, type ImportRecord } from "./columns.js";
import { readSheet } from "./workbook.js";

export const IMPORT_MAX_ROWS = 2000;
export const IMPORT_MAX_BYTES = 5 * 1024 * 1024;
const MAX_ERRORS = 200;

const norm = (text: string) => text.trim().toLowerCase().normalize("NFC");

export type ImportResult = { total: number; valid: number; errors: ImportError[]; imported: number };

// Kiểm và nhập một file. dryRun chỉ kiểm. Nhập thật chạy một transaction: còn lỗi thì không nhập dòng nào
export async function runImport(template: AnyTemplate, buffer: Buffer, dryRun: boolean, ctx: ImportContext): Promise<ImportResult> {
  const spec = template.import;
  if (!spec) throw new HttpError(400, "Mục này chỉ xuất được, không nhập từ Excel.", "NOT_IMPORTABLE");
  let sheet: Awaited<ReturnType<typeof readSheet>>;
  try {
    sheet = await readSheet(buffer);
  } catch {
    throw new HttpError(400, "Không đọc được file. Chọn file .xlsx tải từ CMS hoặc lưu lại bằng Excel.", "BAD_FILE");
  }
  if (!sheet) throw new HttpError(400, "File không có sheet nào.", "BAD_FILE");
  if (sheet.rows.length > IMPORT_MAX_ROWS) throw new HttpError(400, `File có ${sheet.rows.length} dòng, tối đa ${IMPORT_MAX_ROWS}. Chia thành nhiều file.`, "TOO_MANY_ROWS");

  const errors: ImportError[] = [];
  const columns = (template.columns as Column<unknown>[]).filter((c) => !c.exportOnly);
  const headerOf = (key: string) => template.columns.find((c: Column<unknown>) => c.key === key)?.header ?? key;
  const index = new Map(sheet.headers.map((h, i) => [norm(h), i]));
  for (const c of columns) {
    if (c.required && !index.has(norm(c.header))) errors.push({ row: 1, column: c.header, message: "Thiếu cột này. Tải file mẫu để xem đúng tiêu đề." });
  }
  if (errors.length) return { total: sheet.rows.length, valid: 0, errors, imported: 0 };

  // Đọc từng ô theo kiểu cột
  const parsed: { row: number; values: Record<string, unknown>; bad: boolean }[] = [];
  for (const { row, cells } of sheet.rows) {
    const values: Record<string, unknown> = {};
    let bad = false;
    for (const c of columns) {
      const at = index.get(norm(c.header));
      const result = readCell(c, at === undefined ? null : cells[at]);
      if ("error" in result) {
        errors.push({ row, column: c.header, message: result.error });
        bad = true;
      } else values[c.key] = result.value;
    }
    parsed.push({ row, values, bad });
  }

  // Gom dòng thành bản ghi
  const records: (ImportRecord & { bad: boolean })[] = [];
  if (spec.groupBy) {
    const groups = new Map<string, ImportRecord & { bad: boolean }>();
    for (const p of parsed) {
      const key = String(p.values[spec.groupBy] ?? "");
      const group = groups.get(key) ?? { rows: [], values: [], bad: false };
      group.rows.push(p.row);
      group.values.push(p.values);
      group.bad ||= p.bad;
      if (!groups.has(key)) {
        groups.set(key, group);
        records.push(group);
      }
    }
  } else for (const p of parsed) records.push({ rows: [p.row], values: [p.values], bad: p.bad });

  const lookups = spec.prepare ? await spec.prepare() : undefined;
  const inputs: { input: unknown; key: string; row: number }[] = [];
  const seen = new Map<string, number>();
  for (const record of records) {
    if (record.bad) continue;
    let body: unknown;
    try {
      body = spec.toInput(record.values, lookups);
    } catch (error) {
      if (!(error instanceof CellError)) throw error;
      errors.push({ row: record.rows[error.index] ?? record.rows[0], column: headerOf(error.column), message: error.message });
      continue;
    }
    const result = spec.schema.safeParse(body);
    if (!result.success) {
      for (const issue of result.error.issues) {
        // Lỗi ở dòng con (items.2.quantity) trỏ về đúng dòng trong file
        const at = issue.path.find((p) => typeof p === "number");
        const field = [...issue.path].reverse().find((p) => typeof p === "string") as string | undefined;
        errors.push({ row: record.rows[typeof at === "number" ? at : 0] ?? record.rows[0], column: headerOf(field ?? spec.keyColumn), message: vietnamese(issue.message) });
      }
      continue;
    }
    const key = spec.key(result.data);
    const first = seen.get(key);
    if (first !== undefined) {
      errors.push({ row: record.rows[0], column: headerOf(spec.keyColumn), message: `Trùng với dòng ${first} trong file.` });
      continue;
    }
    seen.set(key, record.rows[0]);
    inputs.push({ input: result.data, key, row: record.rows[0] });
  }

  const existing = await spec.existing(inputs.map((i) => i.key));
  const fresh = inputs.filter((i) => {
    if (!existing.has(i.key)) return true;
    errors.push({ row: i.row, column: headerOf(spec.keyColumn), message: spec.duplicateMessage });
    return false;
  });

  errors.sort((a, b) => a.row - b.row);
  const result = { total: records.length, valid: fresh.length, errors: errors.slice(0, MAX_ERRORS), imported: 0 };
  if (dryRun) return result;
  if (errors.length) throw new HttpError(409, `File còn ${errors.length} lỗi. Kiểm tra lại rồi nhập.`, "IMPORT_INVALID");
  await prisma.$transaction(
    async (tx) => {
      for (const item of fresh) {
        try {
          await spec.create(tx, item.input, ctx);
        } catch (error) {
          // Lỗi nghiệp vụ lúc tạo (thiếu kho...): báo kèm số dòng, cả file không nhập
          if (error instanceof HttpError) throw new HttpError(error.status, `Dòng ${item.row}: ${error.message}`, error.code);
          throw error;
        }
      }
    },
    { timeout: 120_000, maxWait: 10_000 },
  );
  return { ...result, imported: fresh.length };
}

// Lỗi mặc định của zod là tiếng Anh (schema chưa ghi câu riêng): đổi sang câu tiếng Việt chung
function vietnamese(message: string) {
  if (!/^(Invalid|Too|Expected|Required)/i.test(message)) return message;
  if (/^Invalid option/i.test(message)) return `Giá trị không dùng được ở đây (${message.replace(/^.*one of /i, "").replace(/"/g, "")}).`;
  if (/^Too small/i.test(message)) return "Giá trị quá ngắn hoặc quá nhỏ.";
  if (/^Too big/i.test(message)) return "Giá trị quá dài hoặc quá lớn.";
  if (/required|undefined/i.test(message)) return "Ô này bắt buộc.";
  return "Giá trị chưa đúng định dạng.";
}
