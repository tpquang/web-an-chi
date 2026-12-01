import { useEffect, useRef, useState } from "react";
import { Field } from "../ui/Field";

// Soạn nội dung HTML của trang tự soạn (quy định, hợp đồng mẫu). Hai chế độ:
// "Soạn trực quan" bấm vào chữ là sửa như Word; "Mã HTML" sửa thẳng thẻ. API lọc thẻ không cho phép khi lưu
// (apps/api/src/lib/html.ts), nên dán từ Word chỉ giữ chữ thuần để không kéo theo định dạng rác
type Props = { value: string; onChange: (value: string) => void; disabled?: boolean; error?: string };
type Mode = "visual" | "code";

// Giống cách web hiện (apps/web/src/components/html-body.tsx) ở mức đủ đọc khi soạn
const preview = [
  "min-h-96 bg-surface px-4 py-3 leading-relaxed outline-none",
  "[&_p]:mb-3 [&_a]:underline [&_h2]:mt-8 [&_h2]:mb-3 [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:mt-5 [&_h3]:mb-2 [&_h3]:font-semibold",
  "[&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-5 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-5",
  "[&_table]:mb-4 [&_table]:w-full [&_table]:text-sm [&_caption]:text-left [&_caption]:text-ink-2 [&_th]:border-b [&_th]:border-line [&_th]:py-1 [&_th]:text-left [&_td]:border-b [&_td]:border-line [&_td]:py-1",
  "[&_.doc-head]:mb-6 [&_.doc-head]:grid [&_.doc-head]:grid-cols-2 [&_.doc-head]:gap-4 [&_.doc-head]:rounded-lg [&_.doc-head]:bg-paper-2 [&_.doc-head]:p-3 [&_.doc-head]:text-sm",
  "[&_.doc-head_p]:mb-0 [&_.doc-sign]:mt-8 [&_.doc-sign]:flex [&_.doc-sign]:justify-around [&_.doc-sign]:text-center [&_.doc-sign_p]:mb-0",
  "[&_.doc-note]:text-sm [&_.doc-note]:text-ink-3 [&_.text-right]:text-right [&_.text-center]:text-center",
].join(" ");

const TOOLS: { label: string; title: string; run: () => void }[] = [
  { label: "Đoạn", title: "Đoạn văn thường", run: () => document.execCommand("formatBlock", false, "p") },
  { label: "H2", title: "Tiêu đề lớn (chương)", run: () => document.execCommand("formatBlock", false, "h2") },
  { label: "H3", title: "Tiêu đề nhỏ (điều)", run: () => document.execCommand("formatBlock", false, "h3") },
  { label: "B", title: "Chữ đậm", run: () => document.execCommand("bold") },
  { label: "I", title: "Chữ nghiêng", run: () => document.execCommand("italic") },
  { label: "1.", title: "Danh sách đánh số", run: () => document.execCommand("insertOrderedList") },
  { label: "•", title: "Danh sách gạch đầu dòng", run: () => document.execCommand("insertUnorderedList") },
];

export function HtmlEditor({ value, onChange, disabled, error }: Props) {
  const [mode, setMode] = useState<Mode>("visual");
  const box = useRef<HTMLDivElement>(null);

  // Chỉ ghi lại innerHTML khi giá trị đổi từ ngoài (tải trang, sửa ở chế độ mã), để con trỏ không nhảy khi đang gõ
  useEffect(() => {
    const el = box.current;
    if (el && el.innerHTML !== value) el.innerHTML = value;
  }, [value, mode]);

  const tabClass = (m: Mode) =>
    `min-h-9 rounded-md px-2.5 text-xs font-semibold ${mode === m ? "bg-surface text-wood" : "text-ink-2 hover:bg-surface hover:text-wood"}`;

  return (
    <Field
      label="Nội dung"
      error={error}
      hint="Bấm vào chữ để sửa, ví dụ điền các chỗ “…”. Chọn chữ rồi bấm nút ở thanh công cụ để đổi kiểu. Bảng và khung đầu văn bản sửa ở “Mã HTML”."
    >
      <div className="overflow-hidden rounded-xl border border-line-strong focus-within:border-wood">
        <div role="toolbar" aria-label="Định dạng nội dung" className="flex flex-wrap gap-1 border-b border-line bg-paper-2 p-1">
          <button type="button" aria-pressed={mode === "visual"} onClick={() => setMode("visual")} className={tabClass("visual")}>
            Soạn trực quan
          </button>
          <button type="button" aria-pressed={mode === "code"} onClick={() => setMode("code")} className={tabClass("code")}>
            Mã HTML
          </button>
          {mode === "visual" && (
            <>
              <span className="mx-1 w-px self-stretch bg-line" aria-hidden />
              {TOOLS.map((tool) => (
                <button
                  key={tool.label}
                  type="button"
                  title={tool.title}
                  aria-label={tool.title}
                  // Giữ vùng chọn trong khung soạn khi bấm nút
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    tool.run();
                    if (box.current) onChange(box.current.innerHTML);
                  }}
                  disabled={disabled}
                  className="min-h-9 min-w-9 rounded-md px-2.5 text-xs font-semibold text-ink-2 hover:bg-surface hover:text-wood"
                >
                  {tool.label}
                </button>
              ))}
            </>
          )}
        </div>
        {mode === "visual" ? (
          <div
            ref={box}
            role="textbox"
            aria-multiline="true"
            aria-label="Nội dung trang"
            aria-invalid={Boolean(error)}
            contentEditable={!disabled}
            suppressContentEditableWarning
            onInput={(e) => onChange(e.currentTarget.innerHTML)}
            onPaste={(e) => {
              e.preventDefault();
              document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
            }}
            className={preview}
          />
        ) : (
          <textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
            rows={26}
            spellCheck={false}
            aria-label="Mã HTML của trang"
            aria-invalid={Boolean(error)}
            className="block w-full resize-y bg-surface px-3 py-2 font-mono text-sm leading-relaxed outline-none"
          />
        )}
      </div>
    </Field>
  );
}
