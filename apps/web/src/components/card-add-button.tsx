"use client";

import { addToCart } from "./add-to-cart";
import { PlusIcon } from "./icons";

// Nút tròn trên thẻ sản phẩm: thêm 1 món vào giỏ mà không phải mở trang sản phẩm (yêu cầu chủ shop 11/2026).
// Nằm trên lớp link phủ cả thẻ (relative z-1) nên bấm nút không mở trang sản phẩm
export function CardAddButton({ slug, name }: { slug: string; name: string }) {
  return (
    <button
      type="button"
      onClick={() => addToCart(slug, 1)}
      aria-label={`Thêm ${name} vào giỏ`}
      className="relative z-1 inline-flex size-11 flex-none items-center justify-center rounded-full bg-wood text-on-wood transition-colors duration-(--d-fast) hover:bg-wood-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wood"
    >
      <PlusIcon size={20} />
    </button>
  );
}
