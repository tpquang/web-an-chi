"use client";

import { addToCart } from "./add-to-cart";
import { Button } from "./ui/button";

// Nút "Thêm vào giỏ" một món, cho thẻ sản phẩm gọn trong bài viết. Mở bảng giỏ sau khi thêm như mọi nút thêm vào giỏ
export function QuickAddButton({ slug, name }: { slug: string; name: string }) {
  return (
    <Button size="sm" onClick={() => addToCart(slug, 1)} aria-label={`Thêm ${name} vào giỏ`} className="relative z-1">
      Thêm vào giỏ
    </Button>
  );
}
