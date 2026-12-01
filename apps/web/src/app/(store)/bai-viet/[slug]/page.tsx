import { cache } from "react";
import { PostBody } from "@/components/post-body";
import { PostGrid } from "@/components/post-card";
import { PostMenu } from "@/components/post-menu";
import { PostProducts } from "@/components/post-products";
import { PageBreadcrumb } from "@/components/ui/page-breadcrumb";
import { PageFrame, Section } from "@/components/ui/layout";
import { getPost, getPosts } from "@/lib/api";
import { type Heading, parseContent } from "@/lib/content";
import { postHref, postsHref, topicHref } from "@/lib/links";
import { notFoundOrRedirect } from "@/lib/redirect";
import { absoluteImage, absoluteUrl, defaultOgImage, pageMeta, publisherLd, safeJsonLd } from "@/lib/seo";
import { formatDate } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

// Số bài liên quan cuối trang
const RELATED = 3;

// Không dựng sẵn lúc build; mỗi slug dựng ở lần xem đầu rồi cache theo revalidate của fetch
export function generateStaticParams() {
  return [];
}

const loadPost = cache(async (slug: string) => {
  const post = await getPost(slug);
  if (!post) return notFoundOrRedirect(postHref(slug));
  return post;
});

export async function generateMetadata({ params }: Props) {
  const post = await loadPost((await params).slug);
  const meta = pageMeta({
    title: post.metaTitle ?? post.title,
    description: post.metaDescription ?? post.excerpt,
    path: postHref(post.slug),
    noindex: post.noindex,
    ogTitle: post.ogTitle,
    ogDescription: post.ogDescription,
    image: post.ogImageUrl ?? post.coverUrl ?? undefined,
  });
  return {
    ...meta,
    openGraph: {
      ...meta.openGraph,
      type: "article",
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
    },
  };
}

export default async function PostPage({ params }: Props) {
  const post = await loadPost((await params).slug);
  const [sameTopic, latest] = await Promise.all([
    getPosts({ category: post.category.slug, exclude: post.slug, limit: RELATED }),
    getPosts({ exclude: post.slug, limit: RELATED * 2 }),
  ]);
  // 3 bài liên quan: ưu tiên cùng chủ đề, thiếu thì bù bài mới nhất
  const related = [...sameTopic.data, ...latest.data.filter((item) => !sameTopic.data.some((same) => same.id === item.id))].slice(0, RELATED);
  const blocks = parseContent(post.content);
  const headings = blocks.filter((block): block is Heading => block.type === "h2" || block.type === "h3");
  const crumbs = [
    { name: "Trang chủ", href: "/" },
    { name: "Bài viết", href: postsHref },
    { name: post.category.name, href: topicHref(post.category.slug) },
    { name: post.title, href: postHref(post.slug) },
  ];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt ?? undefined,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    author: { "@type": "Organization", name: post.authorName },
    publisher: publisherLd,
    mainEntityOfPage: absoluteUrl(postHref(post.slug)),
    inLanguage: "vi",
    // Google khuyến nghị Article có ảnh: chưa có ảnh bìa thì dùng ảnh chia sẻ mặc định
    image: [absoluteImage(post.coverUrl ?? defaultOgImage)],
  };

  return (
    <PageFrame>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <PageBreadcrumb crumbs={crumbs} />
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-6">
        <article className="lg:col-span-8">
          <header className="mb-8">
            <h1 className="font-serif text-[clamp(32px,4vw,48px)] leading-[1.1]">{post.title}</h1>
            {post.excerpt && <p className="mt-4 max-w-[68ch] font-quote text-2xl leading-[1.45] text-ink-2">{post.excerpt}</p>}
            <p className="mt-4 text-sm text-ink-3">
              {post.authorName} · Đăng <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
              {post.updatedAt.slice(0, 10) !== post.publishedAt.slice(0, 10) && (
                <>
                  {" "}
                  · Cập nhật <time dateTime={post.updatedAt}>{formatDate(post.updatedAt)}</time>
                </>
              )}
            </p>
          </header>
          {/* Điện thoại: mục lục đầu bài. Máy tính: mục lục ở cột phải */}
          <div className="lg:hidden">
            <PostMenu headings={headings} />
          </div>
          <PostBody blocks={blocks} />
        </article>

        <aside className="flex flex-col gap-6 lg:col-span-4 lg:min-w-55">
          <PostProducts products={post.products} />
          <div className="hidden lg:block lg:flex-1">
            <PostMenu headings={headings} variant="side" />
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <Section title="Bài viết liên quan" id="bai-lien-quan">
          <PostGrid posts={related} />
        </Section>
      )}
    </PageFrame>
  );
}
