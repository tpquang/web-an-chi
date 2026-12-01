import type { PageFile } from "@/lib/page-files";
import { DownloadIcon } from "./icons";

// Khối "Tải file mẫu" ở trang tự soạn (quy định, hợp đồng). Link thường có thuộc tính download, không qua <Link> của Next
export function PageDownloads({ files }: { files: PageFile[] }) {
  if (files.length === 0) return null;
  return (
    <section aria-labelledby="tai-file-mau" className="rounded-3xl border border-edge bg-surface p-5">
      <h2 id="tai-file-mau" className="font-serif text-xl">
        Tải file mẫu
      </h2>
      <p className="mt-1 text-sm text-ink-3">Bản Word để in hoặc điền thông tin, nội dung như trang này.</p>
      <ul className="mt-3 flex flex-col gap-2">
        {files.map((file) => (
          <li key={file.href}>
            <a
              href={file.href}
              download
              className="flex min-h-11 items-center gap-3 rounded-2xl border border-line px-4 py-3 transition-colors duration-(--d-fast) hover:border-wood hover:text-wood"
            >
              <DownloadIcon size={20} className="flex-none text-wood" />
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{file.label}</span>
                <span className="block text-sm text-ink-3">
                  {file.format} · {file.sizeKb} KB
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
