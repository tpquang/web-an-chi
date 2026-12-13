import type { Prisma } from "../../generated/prisma/client.js";
import type { StaffContext } from "../auth.js";

// Kiểu cột trong file Excel. Ngày lưu dạng YYYY-MM-DD theo giờ Việt Nam, tiền là số nguyên VND
export type ColumnType = "text" | "int" | "number" | "bool" | "date" | "datetime" | "enum";

export type Cell = string | number | boolean | Date | null | undefined;

export type Column<Row> = {
  // Khoá dùng khi đọc file và khi báo lỗi (trùng tên trường của schema nhập thì lỗi zod tự trỏ đúng cột)
  key: string;
  header: string;
  type: ColumnType;
  required?: boolean;
  // enum: giá trị lưu → nhãn tiếng Việt hiện trong file. Khi nhập nhận cả nhãn lẫn giá trị
  options?: Record<string, string>;
  // Cột chỉ để xem (tồn kho, giá vốn, ngày tạo...), bỏ qua khi nhập
  exportOnly?: boolean;
  note?: string;
  width?: number;
  value: (row: Row) => Cell;
};

// Một bản ghi khi nhập: mỗi dòng một bản ghi, hoặc nhiều dòng gom theo khoá (đơn hàng, đợt nhập)
export type ImportRecord = { rows: number[]; values: Record<string, unknown>[] };

export type ImportError = { row: number; column: string; message: string };

export type ImportContext = { staff: StaffContext };

// Lỗi của một ô khi dựng input (không tìm thấy danh mục, sản phẩm...). index là dòng thứ mấy trong bản ghi
export class CellError extends Error {
  constructor(
    readonly column: string,
    message: string,
    readonly index = 0,
  ) {
    super(message);
  }
}

export type ExcelTemplate<Row = never, Input = never, Lookups = unknown> = {
  // Đoạn đường dẫn admin, cũng là mục phân quyền: /admin/<path>/export.xlsx
  path: string;
  // Tên file: an-chi-<fileName>-<ngày>.xlsx
  fileName: string;
  title: string;
  columns: Column<Row>[];
  load: () => Promise<Row[]>;
  import?: {
    // Mô tả ngắn hiện ở sheet Hướng dẫn: nhập tạo gì, gom dòng thế nào
    guide: string;
    // Có thì gom các dòng cùng khoá thành một bản ghi (giá trị cột này)
    groupBy?: string;
    // Cột hiện lỗi trùng
    keyColumn: string;
    prepare?: () => Promise<Lookups>;
    // Dựng body giống request tạo mới; ném CellError khi ô tham chiếu không tồn tại
    toInput: (record: ImportRecord["values"], lookups: Lookups) => unknown;
    // Schema của route tạo mới
    schema: { safeParse: (value: unknown) => { success: true; data: Input } | { success: false; error: { issues: { path: PropertyKey[]; message: string }[] } } };
    key: (input: Input) => string;
    // Khoá đã có trong database
    existing: (keys: string[]) => Promise<Set<string>>;
    duplicateMessage: string;
    create: (tx: Prisma.TransactionClient, input: Input, ctx: ImportContext) => Promise<unknown>;
  };
};

// Gom kiểu để danh sách mẫu chứa được mẫu có Row, Input khác nhau
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyTemplate = ExcelTemplate<any, any, any>;

export const defineTemplate = <Row, Input, Lookups = unknown>(template: ExcelTemplate<Row, Input, Lookups>) => template as unknown as AnyTemplate;

export const yesNo = { true: "Có", false: "Không" } as const;

const VN_OFFSET_MS = 7 * 3600_000;

// Ngày (theo giờ Việt Nam) → Date UTC 00:00 để Excel hiện đúng ngày, không lệch múi giờ
export function excelDate(value: Date | null | undefined) {
  if (!value) return null;
  const vn = new Date(value.getTime() + VN_OFFSET_MS);
  return new Date(Date.UTC(vn.getUTCFullYear(), vn.getUTCMonth(), vn.getUTCDate()));
}

// Ngày giờ theo giờ Việt Nam, Excel không có múi giờ nên dời sẵn 7 tiếng
export function excelDateTime(value: Date | null | undefined) {
  return value ? new Date(value.getTime() + VN_OFFSET_MS) : null;
}

const normalize = (text: string) => text.trim().toLowerCase().normalize("NFC");

// Đổi giá trị một ô về kiểu của cột. Trả { value } hoặc { error } với câu tiếng Việt
export function readCell(column: Column<unknown>, raw: unknown): { value: unknown } | { error: string } {
  const value = unwrap(raw);
  const empty = value === null || value === undefined || (typeof value === "string" && value.trim() === "");
  if (empty) return column.required ? { error: "Ô này bắt buộc." } : { value: undefined };

  switch (column.type) {
    case "text":
      return { value: value instanceof Date ? isoDay(value) : String(value).trim() };
    case "int":
    case "number": {
      const n = typeof value === "number" ? value : parseNumber(String(value));
      if (n === null || !Number.isFinite(n)) return { error: "Phải là số." };
      if (column.type === "int" && !Number.isInteger(n)) return { error: "Phải là số nguyên." };
      return { value: n };
    }
    case "bool": {
      if (typeof value === "boolean") return { value };
      const text = normalize(String(value));
      if (["có", "co", "x", "yes", "true", "1"].includes(text)) return { value: true };
      if (["không", "khong", "no", "false", "0"].includes(text)) return { value: false };
      return { error: 'Ghi "Có" hoặc "Không".' };
    }
    case "date":
    case "datetime": {
      if (value instanceof Date) return { value: isoDay(value) };
      const text = String(value).trim();
      const vn = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
      const iso = vn ? `${vn[3]}-${vn[2].padStart(2, "0")}-${vn[1].padStart(2, "0")}` : text.slice(0, 10);
      return /^\d{4}-\d{2}-\d{2}$/.test(iso) && !Number.isNaN(Date.parse(iso)) ? { value: iso } : { error: "Ngày dạng ngày/tháng/năm, ví dụ 05/12/2026." };
    }
    case "enum": {
      const options = column.options ?? {};
      const text = normalize(String(value));
      const found = Object.entries(options).find(([key, label]) => normalize(key) === text || normalize(label) === text);
      return found ? { value: found[0] } : { error: `Chọn một trong: ${Object.values(options).join(", ")}.` };
    }
  }
}

// Ô Excel có thể là công thức, link, chữ nhiều định dạng: lấy giá trị hiển thị
function unwrap(raw: unknown): unknown {
  if (raw && typeof raw === "object" && !(raw instanceof Date)) {
    const cell = raw as { result?: unknown; text?: unknown; richText?: { text: string }[]; hyperlink?: string };
    if (cell.richText) return cell.richText.map((part) => part.text).join("");
    if ("result" in cell) return unwrap(cell.result);
    if (typeof cell.text === "string") return cell.text;
    if (cell.hyperlink) return cell.hyperlink;
  }
  return raw;
}

// Nhận 1.200.000, 1,200,000, 1200000; số lẻ dùng dấu phẩy hoặc chấm khi chỉ có một dấu
function parseNumber(text: string) {
  const clean = text.replace(/\s|đ|vnd/gi, "");
  if (!/^-?[\d.,]+$/.test(clean)) return null;
  const grouped = /^-?\d{1,3}([.,]\d{3})+$/.test(clean);
  if (grouped) return Number(clean.replace(/[.,]/g, ""));
  return Number(clean.replace(",", "."));
}

const isoDay = (date: Date) => date.toISOString().slice(0, 10);
