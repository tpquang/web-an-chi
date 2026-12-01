import { cache } from "react";
import { HtmlBody } from "@/components/html-body";
import { OpenChatButton } from "@/components/open-chat-button";
import { PageDownloads } from "@/components/page-downloads";
import { PostBody } from "@/components/post-body";
import { PostMenu } from "@/components/post-menu";
import { Button } from "@/components/ui/button";
import { PageBreadcrumb } from "@/components/ui/page-breadcrumb";
import { PageFrame } from "@/components/ui/layout";
import { getContentPage } from "@/lib/api";
import { type Heading, htmlHeadings, parseContent } from "@/lib/content";
import { contentPageHref } from "@/lib/links";
import { PAGE_FILES } from "@/lib/page-files";
import { notFoundOrRedirect } from "@/lib/redirect";
import { pageMeta } from "@/lib/seo";
import { formatDate } from "@/lib/site";

// Trang tự soạn ở CMS > Trang nội dung: bảo hành, chính sách đại lý, cộng tác viên...
// Route tĩnh cùng cấp (san-pham, bai-viet...) luôn được ưu tiên; API cấm slug trùng các route đó
type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return [];
}

const loadPage = cache(async (slug: string) => {
  const page = await getContentPage(slug);
  if (!page) return notFoundOrRedirect(contentPageHref(slug));
  return page;
});

export async function generateMetadata({ params }: Props) {
  const page = await loadPage((await params).slug);
  return pageMeta({
    title: page.metaTitle ?? page.title,
    description: page.metaDescription ?? page.summary,
    path: contentPageHref(page.slug),
    noindex: page.noindex,
    ogTitle: page.ogTitle,
    ogDescription: page.ogDescription,
    image: page.ogImageUrl ?? undefined,
  });
}

export default async function ContentPage({ params }: Props) {
  const page = await loadPage((await params).slug);
  // Mục lục lấy từ tiêu đề mục của nội dung; HTML gắn thêm id cho tiêu đề chưa có
  const html = page.format === "HTML" ? htmlHeadings(page.content) : null;
  const blocks = html ? [] : parseContent(page.content);
  const headings = html ? html.headings : blocks.filter((block): block is Heading => block.type === "h2" || block.type === "h3");
  const files = PAGE_FILES[page.slug] ?? [];
  const hasSide = headings.length >= 2 || files.length > 0;
  const crumbs = [
    { name: "Trang chủ", href: "/" },
    { name: page.title, href: contentPageHref(page.slug) },
  ];

  return (
    <PageFrame>
      <PageBreadcrumb crumbs={crumbs} />
      <div className={hasSide ? "grid gap-10 lg:grid-cols-12 lg:gap-6" : ""}>
      <article className={hasSide ? "lg:col-span-8" : "max-w-[68ch]"}>
        <header className="mb-8">
          <h1 className="font-serif text-[clamp(32px,4vw,48px)] leading-[1.1]">{page.title}</h1>
          {page.summary && <p className="mt-3 text-lg text-ink-2">{page.summary}</p>}
          <p className="mt-4 text-sm text-ink-3">
            Cập nhật <time dateTime={page.updatedAt}>{formatDate(page.updatedAt)}</time>
          </p>
        </header>
        {/* Điện thoại: file mẫu và mục lục ở đầu nội dung. Máy tính: ở cột phải */}
        {files.length > 0 && (
          <div className="mb-8 lg:hidden">
            <PageDownloads files={files} />
          </div>
        )}
        <div className="lg:hidden">
          <PostMenu headings={headings} />
        </div>
        {html ? <HtmlBody html={html.html} /> : <PostBody blocks={blocks} />}
        {page.ctaLabel && page.ctaHref && (
          <div className="mt-10">
            {page.ctaHref === "#chat" ? (
              <OpenChatButton>{page.ctaLabel}</OpenChatButton>
            ) : (
              <Button href={page.ctaHref} external={page.ctaHref.startsWith("https:")}>
                {page.ctaLabel}
              </Button>
            )}
          </div>
        )}
      </article>
      {hasSide && (
        <aside className="hidden flex-col gap-6 lg:col-span-4 lg:flex lg:min-w-55">
          <PageDownloads files={files} />
          <div className="flex-1">
            <PostMenu headings={headings} variant="side" />
          </div>
        </aside>
      )}
      </div>
    </PageFrame>
  );
}
