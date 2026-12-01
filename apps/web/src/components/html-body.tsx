// Nội dung HTML của trang tự soạn (format = HTML): văn bản quy định, hợp đồng mẫu có chương, điều, bảng.
// API đã lọc thẻ và thuộc tính (apps/api/src/lib/html.ts) trước khi trả, nên render thẳng.
// Class được phép trong HTML: doc-head (hai cột tên đơn vị và quốc hiệu), doc-sign (chỗ ký), doc-note (chữ nhỏ),
// text-right, text-center. Thêm class thì thêm cả ở danh sách của API
const style = [
  "max-w-[68ch] text-justify leading-[1.75]",
  "[&_p]:mb-4 [&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:text-wood",
  "[&_h2]:mt-12 [&_h2]:mb-4 [&_h2]:scroll-mt-24 [&_h2]:font-serif [&_h2]:text-[28px] [&_h2]:leading-[1.2]",
  "[&_h3]:mt-8 [&_h3]:mb-2 [&_h3]:scroll-mt-24 [&_h3]:font-medium [&_h3]:text-ink",
  "[&_h4]:mt-6 [&_h4]:mb-2 [&_h4]:font-medium",
  "[&_ol]:mb-4 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-5 [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5",
  "[&_blockquote]:my-10 [&_blockquote]:px-4 [&_blockquote]:text-center [&_blockquote]:font-quote [&_blockquote]:text-[28px] [&_blockquote]:leading-[1.4] [&_blockquote]:text-wood [&_blockquote_p]:mb-0",
  "[&_hr]:my-8 [&_hr]:border-line",
  "[&_table]:mb-6 [&_table]:block [&_table]:w-full [&_table]:overflow-x-auto [&_table]:text-sm md:[&_table]:table",
  "[&_caption]:mb-2 [&_caption]:text-left [&_caption]:text-ink-2",
  "[&_th]:border-b [&_th]:border-line [&_th]:py-2 [&_th]:pr-4 [&_th]:text-left [&_th]:font-medium",
  "[&_td]:border-b [&_td]:border-line [&_td]:py-2 [&_td]:pr-4 [&_td]:text-left",
  "[&_.doc-head]:mb-8 [&_.doc-head]:grid [&_.doc-head]:gap-4 [&_.doc-head]:rounded-3xl [&_.doc-head]:bg-surface [&_.doc-head]:p-6 [&_.doc-head]:text-sm [&_.doc-head]:text-ink-2 sm:[&_.doc-head]:grid-cols-2",
  "[&_.doc-head_p]:mb-0 [&_.doc-head_strong]:font-medium [&_.doc-head_strong]:text-ink",
  "[&_.doc-sign]:mt-10 [&_.doc-sign]:flex [&_.doc-sign]:flex-wrap [&_.doc-sign]:justify-around [&_.doc-sign]:gap-6 [&_.doc-sign]:text-center",
  "[&_.doc-sign_p]:mb-0 [&_.doc-sign_em]:text-sm [&_.doc-sign_em]:text-ink-3",
  "[&_.doc-note]:text-sm [&_.doc-note]:text-ink-3",
  "[&_.text-right]:text-left sm:[&_.text-right]:text-right [&_.text-center]:text-center",
].join(" ");

export function HtmlBody({ html }: { html: string }) {
  return <div className={style} dangerouslySetInnerHTML={{ __html: html }} />;
}
