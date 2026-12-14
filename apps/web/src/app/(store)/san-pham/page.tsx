import Link from "next/link";
import { notFound } from "next/navigation";
import { LaunchStrip } from "@/components/launch/launch-notice";
import { ProductGrid } from "@/components/product-card";
import { PageFrame, PageHeader } from "@/components/ui/layout";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/states";
import { getCategories, getProducts, hasProducts } from "@/lib/api";
import { categoryHref, pagedHref, productsHref } from "@/lib/links";
import { staticPageMeta } from "@/lib/page-seo";
import { parsePage } from "@/lib/seo";

type Props = { searchParams: Promise<{ trang?: string | string[] }> };

export async function generateMetadata({ searchParams }: Props) {
  const page = parsePage((await searchParams).trang);
  return staticPageMeta("products", pagedHref(productsHref, page), page);
}

export default async function ProductsPage({ searchParams }: Props) {
  const page = parsePage((await searchParams).trang);
  const [products, categories] = await Promise.all([getProducts({ page }), getCategories()]);
  if (page > products.meta.totalPages) notFound();

  return (
    <PageFrame>
      <PageHeader
        title="Sản phẩm trầm hương"
        desc="Nụ trầm, nhang trầm và vòng tay trầm hương, chọn món hợp với khoảnh khắc của bạn."
        crumbs={[
          { name: "Trang chủ", href: "/" },
          { name: "Sản phẩm", href: productsHref },
        ]}
      />
      <nav aria-label="Danh mục sản phẩm" className="mb-8">
        <ul className="flex flex-wrap gap-2">
          {categories.filter(hasProducts).map((category) => (
            <li key={category.id}>
              <Link
                href={categoryHref(category.slug)}
                className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm hover:border-wood hover:text-wood"
              >
                {category.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <LaunchStrip>Bạn có thể xem trước sản phẩm và giá. Nút thêm vào giỏ sẽ mở vào ngày này.</LaunchStrip>
      {products.data.length === 0 ? (
        <EmptyState title="Shop đang lên kệ sản phẩm mới." desc="Bạn ghé lại sau ít hôm nhé, trong lúc chờ có thể đọc vài bài về trầm cho vui." />
      ) : (
        <ProductGrid products={products.data} priorityCount={4} />
      )}
      <Pagination
        page={page}
        totalPages={products.meta.totalPages}
        hrefFor={(p) => pagedHref(productsHref, p)}
        label="Phân trang sản phẩm"
      />
    </PageFrame>
  );
}
