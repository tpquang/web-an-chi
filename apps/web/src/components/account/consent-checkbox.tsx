"use client";

import Link from "next/link";
import { useEffect } from "react";
import { CONSENT_INPUT_ID, setConsentChecked, setConsentError, useConsentChecked, useConsentError } from "@/lib/consent";
import { policyHref, privacyHref } from "@/lib/links";
import { Checkbox } from "../ui/field";

const link = "font-medium text-wood underline-offset-4 hover:underline";

// Câu đồng ý dùng chung: form đăng nhập, tạo tài khoản, nút Google, hộp hỏi khi thêm vào giỏ.
// Sửa câu này thì đọc lại mục "Đồng ý" ở trang /chinh-sach-bao-mat cho khớp
export function ConsentText() {
  return (
    <>
      Tôi đã đọc và đồng ý với{" "}
      <Link href={policyHref} target="_blank" className={link}>
        Chính sách mua hàng
      </Link>{" "}
      và{" "}
      <Link href={privacyHref} target="_blank" className={link}>
        Chính sách bảo mật
      </Link>
      , cho phép shop thu thập và xử lý thông tin của tôi theo các chính sách này.
    </>
  );
}

// Ô đồng ý, không tích sẵn. Trạng thái và lỗi dùng chung trong trang (lib/consent.ts) để form số điện thoại và nút
// Google bên dưới cùng đọc một ô. Mỗi trang chỉ đặt một ô (id cố định)
export function ConsentCheckbox({ disabled }: { disabled?: boolean }) {
  const checked = useConsentChecked();
  const error = useConsentError();
  // Rời form (đổi đăng nhập sang tạo tài khoản, đóng bảng giỏ) thì bỏ lỗi cũ
  useEffect(() => () => setConsentError(), []);

  return (
    <div>
      <Checkbox
        id={CONSENT_INPUT_ID}
        checked={checked}
        onChange={(e) => setConsentChecked(e.target.checked)}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "loi-dong-y" : undefined}
        label={<ConsentText />}
      />
      {error && (
        <p id="loi-dong-y" role="alert" className="text-sm text-err">
          {error}
        </p>
      )}
    </div>
  );
}
