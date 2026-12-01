import type { Block } from "@/lib/content";

// Chỉ nhận đường dẫn nội bộ hoặc HTTPS. React render nhãn và văn bản như text.
const inlineLink = /\[([^\]\n]+)\]\((\/[a-z0-9][a-z0-9/-]*|https:\/\/[a-z0-9][^\s()<>\\]*)\)/gi;

function renderInline(text: string) {
  const parts = [];
  let offset = 0;
  for (const match of text.matchAll(inlineLink)) {
    const [syntax, label, href] = match;
    parts.push(text.slice(offset, match.index));
    parts.push(
      <a key={match.index} href={href} className="text-wood underline underline-offset-2">
        {label}
      </a>,
    );
    offset = match.index + syntax.length;
  }
  parts.push(text.slice(offset));
  return parts;
}

export function PostBody({ blocks }: { blocks: Block[] }) {
  return (
    <div className="max-w-[68ch] text-justify leading-[1.75]">
      {blocks.map((block, index) => {
        switch (block.type) {
          case "h2":
            return (
              <h2 key={index} id={block.id} className="mt-10 mb-4 scroll-mt-24 font-serif text-[32px] leading-[1.15]">
                {block.text}
              </h2>
            );
          case "h3":
            return (
              <h3 key={index} id={block.id} className="mt-8 mb-3 scroll-mt-24 font-serif text-2xl leading-tight">
                {block.text}
              </h3>
            );
          case "img":
            return (
              <figure key={index} className="my-8">
                {/* Ảnh trong bài có kích thước tuỳ ý nên dùng img thường, tải lười */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={block.src} alt={block.alt} loading="lazy" decoding="async" className="h-auto w-full rounded-2xl" />
                {block.caption && <figcaption className="mt-2 text-sm text-ink-3">{block.caption}</figcaption>}
              </figure>
            );
          case "quote":
            // Trích dẫn bằng chữ viết tay (font-quote), căn giữa, không căn đều
            return (
              <blockquote key={index} className="my-10 px-4 text-center font-quote text-[28px] leading-[1.4] text-wood sm:text-[32px]">
                {renderInline(block.text)}
              </blockquote>
            );
          case "ul":
            return (
              <ul key={index} className="mb-4 list-disc space-y-1 pl-5">
                {block.items.map((item) => (
                  <li key={item}>{renderInline(item)}</li>
                ))}
              </ul>
            );
          default:
            return (
              <p key={index} className="mb-4">
                {renderInline(block.text)}
              </p>
            );
        }
      })}
    </div>
  );
}
