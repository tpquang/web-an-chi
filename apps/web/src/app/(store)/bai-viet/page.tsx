import { notFound } from "next/navigation";
import { PostGrid } from "@/components/post-card";
import { TopicNav } from "@/components/topic-nav";
import { PageFrame, PageHeader } from "@/components/ui/layout";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/states";
import { getPostCategories, getPosts } from "@/lib/api";
import { pagedHref, postsHref } from "@/lib/links";
import { staticPageMeta } from "@/lib/page-seo";
import { parsePage } from "@/lib/seo";

type Props = { searchParams: Promise<{ trang?: string | string[] }> };

export async function generateMetadata({ searchParams }: Props) {
  const page = parsePage((await searchParams).trang);
  return staticPageMeta("posts", pagedHref(postsHref, page), page);
}

export default async function PostsPage({ searchParams }: Props) {
  const page = parsePage((await searchParams).trang);
  const [posts, topics] = await Promise.all([getPosts({ page }), getPostCategories()]);
  if (page > posts.meta.totalPages) notFound();

  return (
    <PageFrame>
      <PageHeader
        title="Bài viết về trầm hương"
        desc="Mẹo dùng trầm, chuyện về trầm và vài gợi ý cho những dịp lễ trong năm."
        crumbs={[
          { name: "Trang chủ", href: "/" },
          { name: "Bài viết", href: postsHref },
        ]}
      />
      <TopicNav topics={topics} />
      {posts.data.length === 0 ? (
        <EmptyState title="Shop đang viết những bài đầu tiên." desc="Trong lúc chờ, bạn xem mô tả và cách dùng trên từng trang sản phẩm nhé." />
      ) : (
        <PostGrid posts={posts.data} />
      )}
      <Pagination page={page} totalPages={posts.meta.totalPages} hrefFor={(p) => pagedHref(postsHref, p)} label="Phân trang bài viết" />
    </PageFrame>
  );
}
