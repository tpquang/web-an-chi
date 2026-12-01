import Link from "next/link";
import type { Product } from "@/lib/api";
import { productHref } from "@/lib/links";
import { ProductImage } from "./product-image";
import { QuickAddButton } from "./quick-add-button";
import { Price } from "./ui/price";

// Sản phẩm nhắc đến trong bài, dạng thẻ ngang gọn: ảnh nhỏ, tên, giá, nút thêm vào giỏ.
// Máy tính nằm đầu cột phải cạnh bài, điện thoại nằm ngay dưới bài (cột phải xếp xuống dưới).
// Bấm vào thẻ mở trang sản phẩm (link tên phủ cả thẻ), nút thêm vào giỏ nằm trên lớp link
export function PostProducts({ products }: { products: Product[] }) {
  if (products.length === 0) return null;
  return (
    <section aria-labelledby="co-trong-bai" className="rounded-3xl border border-edge bg-surface p-5">
      <h2 id="co-trong-bai" className="font-serif text-xl">
        Có trong bài
      </h2>
      <ul className="mt-3 flex flex-col divide-y divide-line">
        {products.map((product) => (
          <li key={product.id} className="group relative flex gap-4 py-4 first:pt-1 last:pb-0">
            <ProductImage image={product.images[0]} alt={product.name} sizes="80px" className="size-20 flex-none" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <h3 className="line-clamp-2 leading-snug font-medium group-hover:text-wood">
                <Link
                  href={productHref(product.slug)}
                  className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-wood"
                >
                  {product.name}
                </Link>
              </h3>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
                <Price value={product.priceVnd} compareAt={product.compareAtPriceVnd} />
                <QuickAddButton slug={product.slug} name={product.name} />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
