import { useRef, useState } from "react";
import { Button } from "./ui/Button";
import { Modal } from "./ui/Modal";
import { showToast } from "./ui/Toast";
import { errorMessage } from "../lib/api";
import { useAuth, type PermissionKey } from "../lib/auth";
import { checkImport, downloadExcel, runImport, type ImportCheck } from "../lib/excel";

type Props = {
  // Đoạn đường dẫn API của mục, ví dụ "products", "inbox/quick-replies"
  path: string;
  // Tên mục, viết thường: "sản phẩm"
  title: string;
  module: PermissionKey;
  // Mục chỉ xuất (sổ kho, hàng tặng...) thì false
  importable?: boolean;
  onImported?: () => void;
  // Chữ trên nút khi một trang có nhiều mục (hộp thư: hội thoại, câu mẫu)
  labels?: { export: string; import: string };
  size?: "sm" | "md";
};

// Hai nút Xuất, Nhập Excel đặt ở đầu trang danh sách. Mỗi nút mở một popup
export function ExcelButtons({ path, title, module, importable = true, onImported, labels = { export: "Xuất Excel", import: "Nhập Excel" }, size = "md" }: Props) {
  const { can } = useAuth();
  const [open, setOpen] = useState<"export" | "import" | null>(null);
  const canImport = importable && can(module, "edit");
  return (
    <>
      <Button variant="outline" size={size} onClick={() => setOpen("export")}>{labels.export}</Button>
      {canImport && <Button variant="outline" size={size} onClick={() => setOpen("import")}>{labels.import}</Button>}
      {open === "export" && <ExportDialog path={path} title={title} onClose={() => setOpen(null)} />}
      {open === "import" && <ImportDialog path={path} title={title} onClose={() => setOpen(null)} onImported={onImported} />}
    </>
  );
}

function ExportDialog({ path, title, onClose }: { path: string; title: string; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  async function download() {
    setBusy(true);
    try {
      const name = await downloadExcel(`/${path}/export.xlsx`);
      showToast("Đã tải file Excel.", { desc: name });
      onClose();
    } catch (err) {
      showToast("Chưa xuất được file", { type: "error", desc: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      open
      onClose={onClose}
      locked={busy}
      title={`Xuất ${title}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Huỷ</Button>
          <Button onClick={download} loading={busy}>Tải file</Button>
        </>
      }
    >
      <div className="flex flex-col gap-2 text-sm text-ink-2">
        <p>File gồm <strong className="text-ink">tất cả {title}</strong> trong hệ thống, không theo bộ lọc đang xem.</p>
        <p>Sheet "Dữ liệu" có dòng tiêu đề cố định khi cuộn; sheet "Hướng dẫn" giải thích từng cột. Cột ghi "Chỉ xuất" chỉ để xem, bỏ qua khi nhập lại.</p>
      </div>
    </Modal>
  );
}

function ImportDialog({ path, title, onClose, onImported }: { path: string; title: string; onClose: () => void; onImported?: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [check, setCheck] = useState<ImportCheck | null>(null);
  const [busy, setBusy] = useState<"template" | "check" | "import" | null>(null);

  async function pick(next: File | null) {
    setFile(next);
    setCheck(null);
    if (!next) return;
    setBusy("check");
    try {
      setCheck(await checkImport(path, next));
    } catch (err) {
      showToast("Chưa kiểm được file", { type: "error", desc: errorMessage(err) });
      setFile(null);
    } finally {
      setBusy(null);
      if (input.current) input.current.value = "";
    }
  }

  async function template() {
    setBusy("template");
    try {
      await downloadExcel(`/${path}/import-template.xlsx`);
    } catch (err) {
      showToast("Chưa tải được file mẫu", { type: "error", desc: errorMessage(err) });
    } finally {
      setBusy(null);
    }
  }

  async function submit() {
    if (!file || !check || check.errors.length > 0 || check.valid === 0) return;
    setBusy("import");
    try {
      const result = await runImport(path, file);
      showToast(`Đã nhập ${result.imported} ${title}.`);
      onImported?.();
      onClose();
    } catch (err) {
      showToast("Chưa nhập được", { type: "error", desc: errorMessage(err) });
    } finally {
      setBusy(null);
    }
  }

  function downloadErrors() {
    if (!check) return;
    const rows = [["Dòng", "Cột", "Lỗi"], ...check.errors.map((e) => [String(e.row), e.column, e.message])];
    const csv = "﻿" + rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `loi-nhap-${path.replace(/\//g, "-")}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const ready = check && check.errors.length === 0 && check.valid > 0;
  return (
    <Modal
      open
      onClose={onClose}
      locked={busy !== null}
      wide
      title={`Nhập ${title} từ Excel`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy !== null}>Huỷ</Button>
          <Button onClick={submit} loading={busy === "import"} disabled={!ready || busy !== null}>
            {check && ready ? `Nhập ${check.valid} dòng` : "Nhập"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4 text-sm">
        <ol className="flex flex-col gap-1 text-ink-2">
          <li>1. Tải file mẫu hoặc xuất file hiện có, điền ở sheet "Dữ liệu".</li>
          <li>2. Chọn file: CMS kiểm từng dòng, chưa ghi gì.</li>
          <li>3. Không còn lỗi thì bấm Nhập. Còn một lỗi thì không dòng nào được nhập. Dòng trùng dữ liệu đã có sẽ báo lỗi.</li>
        </ol>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={template} loading={busy === "template"} disabled={busy !== null}>Tải file mẫu</Button>
          <Button variant="outline" size="sm" onClick={() => input.current?.click()} loading={busy === "check"} disabled={busy !== null}>
            {file ? "Chọn file khác" : "Chọn file .xlsx"}
          </Button>
          <input ref={input} type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => pick(e.target.files?.[0] ?? null)} />
        </div>
        {/* Khung kết quả giữ chiều cao tối thiểu để popup không giật khi có kết quả */}
        <div className="min-h-40 rounded-md bg-paper-2 p-3" aria-live="polite">
          {!file && <p className="text-ink-3">Chưa chọn file.</p>}
          {file && busy === "check" && <p className="text-ink-3">Đang kiểm {file.name}…</p>}
          {file && check && (
            <div className="flex flex-col gap-3">
              <p>
                <strong>{file.name}</strong>: {check.total} {title}, <span className="text-ok">{check.valid} hợp lệ</span>
                {check.errors.length > 0 && <>, <span className="text-err">{check.errors.length} lỗi</span></>}.
              </p>
              {check.errors.length > 0 && (
                <>
                  <div className="max-h-64 overflow-auto rounded-sm border border-line bg-surface">
                    <table className="w-full text-[13px]">
                      <thead className="sticky top-0 bg-paper-2 text-left text-ink-3">
                        <tr><th className="p-2 font-semibold">Dòng</th><th className="p-2 font-semibold">Cột</th><th className="p-2 font-semibold">Lỗi</th></tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {check.errors.map((e, i) => (
                          <tr key={i}><td className="p-2 tabular-nums">{e.row}</td><td className="p-2">{e.column}</td><td className="p-2 text-err">{e.message}</td></tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <Button variant="text" size="sm" className="self-start" onClick={downloadErrors}>Tải danh sách lỗi</Button>
                </>
              )}
              {check.total > 0 && check.valid === 0 && check.errors.length === 0 && <p className="text-ink-3">File không có dòng nào để nhập.</p>}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
