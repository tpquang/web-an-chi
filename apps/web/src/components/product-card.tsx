import Link from "next/link";
import type { Product } from "@/lib/api";
import { productHref } from "@/lib/links";
import { CardAddButton } from "./card-add-button";
import { ProductImage } from "./product-image";
import { Price } from "./ui/price";
import { Tag } from "./ui/tag";
import { notOrderableLabel } from "@/lib/product-status";

// Bấm vào thẻ mở trang sản phẩm (link tên sản phẩm phủ cả thẻ bằng after:), nút tròn góc dưới thêm ngay vào giỏ.
// Không có nhãn hết hàng: kho 0 vẫn đặt được, đơn thành đơn chờ chuẩn bị
export function ProductCard({ product, priority }: { product: Product; priority?: boolean }) {
  return (
    <article className="group relative flex h-full flex-col rounded-3xl border border-edge bg-surface p-2 transition-shadow duration-(--d-base) hover:shadow-e2">
      <div className="overflow-hidden rounded-2xl">
        <ProductImage
          image={product.images[0]}
          alt={product.name}
          sizes="(min-width: 960px) 280px, (min-width: 720px) 33vw, 50vw"
          priority={priority}
          className="transition-transform duration-(--d-slow) ease-(--ease-out) group-hover:scale-[1.03] motion-reduce:transition-none"
        />
      </div>
      <div className="flex flex-1 flex-col px-2 pt-3 pb-2 sm:px-3">
        <p className="text-[13px] text-ink-3">{product.category.name}</p>
        <h3 className="mt-0.5 line-clamp-2 font-medium group-hover:text-wood">
          <Link href={productHref(product.slug)} className="after:absolute after:inset-0 after:rounded-3xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-wood">
            {product.name}
          </Link>
        </h3>
        <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-2">
          {/* Sắp ra mắt, tạm ngừng: chưa nhận đặt nên không có nút thêm vào giỏ, nhãn thay chỗ nút */}
          <Price value={product.priceVnd} compareAt={product.compareAtPriceVnd} />
          {notOrderableLabel(product.status) ? (
            <span className="pb-1">
              <Tag tone="wood">{notOrderableLabel(product.status)}</Tag>
            </span>
          ) : (
            <CardAddButton slug={product.slug} name={product.name} />
          )}
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ products, priorityCount = 0 }: { products: Product[]; priorityCount?: number }) {
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
      {products.map((product, index) => (
        <li key={product.id}>
          <ProductCard product={product} priority={index < priorityCount} />
        </li>
      ))}
    </ul>
  );
}
