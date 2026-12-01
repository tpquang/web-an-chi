import sanitizeHtml from "sanitize-html";

// HTML của trang tự soạn (Page.format = HTML), ví dụ văn bản quy định, hợp đồng mẫu.
// Web render thẳng bằng dangerouslySetInnerHTML nên chỉ giữ thẻ văn bản, bảng, link; bỏ script, style, ảnh, form, sự kiện.
// Lọc khi lưu và khi trả ra web, để dữ liệu sửa thẳng trong database cũng không chèn được mã
const CLASSES = ["doc-head", "doc-sign", "doc-note", "text-right", "text-center"];

const options: sanitizeHtml.IOptions = {
  allowedTags: [
    "h2", "h3", "h4", "p", "br", "hr", "strong", "b", "em", "i", "u", "s", "sub", "sup", "mark", "blockquote",
    "ol", "ul", "li", "table", "caption", "thead", "tbody", "tfoot", "tr", "th", "td", "a", "div", "span",
  ],
  allowedAttributes: {
    a: ["href", "title"],
    ol: ["start", "type"],
    th: ["colspan", "rowspan", "scope"],
    td: ["colspan", "rowspan"],
    "*": ["id", "class"],
  },
  allowedClasses: { "*": CLASSES },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowProtocolRelative: false,
  // Trang đã có H1 là tiêu đề nên h1 trong nội dung thành h2
  transformTags: { h1: "h2" },
};

export function sanitizePageHtml(html: string) {
  return sanitizeHtml(html, options).trim();
}

// Nội dung đã lọc theo định dạng trang. Văn bản thuần web tự tách khối, không cần lọc
export function cleanPageContent(format: "TEXT" | "HTML", content: string) {
  return format === "HTML" ? sanitizePageHtml(content) : content;
}
