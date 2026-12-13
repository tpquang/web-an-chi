import { api } from "./api";

// Kết quả kiểm file nhập (dryRun) và nhập thật, khớp POST /admin/<mục>/import
export type ImportCheck = { total: number; valid: number; errors: { row: number; column: string; message: string }[]; imported: number };

const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

// Tải file .xlsx từ API rồi lưu về máy. Trả tên file đã lưu
export async function downloadExcel(path: string) {
  const bytes = await api.download(path);
  const day = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
  const base = path.replace(/^\//, "").replace(/\/(export|import-template)\.xlsx$/, "").replace(/\//g, "-");
  const name = path.endsWith("import-template.xlsx") ? `an-chi-${base}-mau.xlsx` : `an-chi-${base}-${day}.xlsx`;
  const url = URL.createObjectURL(new Blob([bytes], { type: XLSX }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return name;
}

const asXlsx = (file: File) => new Blob([file], { type: XLSX });

export const checkImport = (path: string, file: File) => api.upload<ImportCheck>(`/${path}/import?dryRun=1`, asXlsx(file), "POST");
export const runImport = (path: string, file: File) => api.upload<ImportCheck>(`/${path}/import?dryRun=0`, asXlsx(file), "POST");
