"use client";

import type { Quote } from "@/lib/client-api";
import { useLaunchLabel } from "../launch/launch-clock";

// Ghi chú dưới giỏ hàng khi đơn là đơn chờ: trước ngày mở bán, hoặc có món shop đang đóng gói thêm
export function PreorderNote({ quote, className = "" }: { quote: Quote; className?: string }) {
  const launchDateLabel = useLaunchLabel();
  if (quote.preorderClosed) {
    return (
      <p className={`rounded-xl bg-warn-soft px-4 py-3 text-sm ${className}`}>
        Shop nhận đơn từ ngày {launchDateLabel}. Giỏ hàng của bạn vẫn được giữ tới lúc đó.
      </p>
    );
  }
  if (!quote.preorder) return null;
  if (quote.backorder) {
    return (
      <p className={`rounded-xl bg-wood-soft px-4 py-3 text-sm ${className}`}>
        <span className="block font-medium text-wood">Có món shop đang chuẩn bị</span>
        Bạn cứ đặt như bình thường nhé. Shop đóng gói xong sẽ gọi báo ngày giao, rồi mới gửi hàng cho bạn.
      </p>
    );
  }
  return (
    <p className={`rounded-xl bg-wood-soft px-4 py-3 text-sm ${className}`}>
      <span className="block font-medium text-wood">Đơn đặt chờ</span>
      Shop mở bán ngày {launchDateLabel}. Bạn cứ đặt như bình thường, shop chuẩn bị hàng rồi gọi xác nhận trước khi giao từ ngày này.
    </p>
  );
}
