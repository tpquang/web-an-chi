"use client";

import { useState } from "react";
import { cart, useCart } from "@/lib/cart";
import { openCartDrawer } from "@/lib/cart-drawer";
import { withConsent } from "@/lib/consent";
import { trackEvent } from "@/lib/track";
import { Button } from "./ui/button";
import { QuantityInput } from "./ui/quantity-input";
import { showToast } from "./ui/toast";

// Nút thêm vào giỏ luôn bấm được, kể cả khi kho đang 0: đơn có món hết hàng thành đơn chờ chuẩn bị,
// shop đóng gói xong rồi giao (API cũng cho qua). Chỉ chặn ở mức tối đa của một dòng trong giỏ
export const LINE_MAX = 99;

// Lần đầu thêm vào giỏ trên trình duyệt này (chưa đăng nhập): hỏi đồng ý chính sách trước, đồng ý xong mới thêm.
// onAdded chạy khi đã thêm thật
export function addToCart(slug: string, quantity: number, onAdded?: (added: number) => void) {
  withConsent(() => {
    const added = addNow(slug, quantity);
    if (added > 0) onAdded?.(added);
  });
}

function addNow(slug: string, quantity: number) {
  const inCart = cart.items().find((item) => item.slug === slug)?.quantity ?? 0;
  const room = Math.max(0, LINE_MAX - inCart);
  if (room === 0) {
    showToast({ type: "error", title: "Đã đủ số lượng tối đa", desc: `Giỏ của bạn đã có ${inCart} món này. Cần nhiều hơn thì nhắn shop nhé.` });
    return 0;
  }
  const added = Math.min(quantity, room);
  cart.add(slug, added, LINE_MAX);
  trackEvent("add_to_cart", { items: [{ item_id: slug, quantity: added }] });
  // Mở bảng giỏ bên phải để khách thấy ngay món vừa thêm và nút đặt hàng
  openCartDrawer();
  return added;
}

export function AddToCart({ slug }: { slug: string; stock?: number; preorder?: boolean }) {
  const [quantity, setQuantity] = useState(1);
  const inCart = useCart().find((item) => item.slug === slug)?.quantity ?? 0;
  const room = Math.max(0, LINE_MAX - inCart);

  function add() {
    addToCart(slug, quantity, () => setQuantity(1));
  }

  return (
    <div className="flex flex-col gap-4">
      <QuantityInput value={quantity} max={Math.max(1, room)} onChange={setQuantity} label="Chọn số lượng" disabled={room === 0} />
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button size="lg" onClick={add} className="sm:min-w-56" disabled={room === 0}>
          Thêm vào giỏ
        </Button>
        {inCart > 0 && <p className="text-sm text-ink-2">Đã có {inCart} trong giỏ.</p>}
      </div>
    </div>
  );
}
