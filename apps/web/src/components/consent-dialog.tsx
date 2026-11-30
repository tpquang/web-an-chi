"use client";

import { useEffect, useRef, useState } from "react";
import { acceptConsentRequest, dismissConsentRequest, useConsentRequest } from "@/lib/consent";
import { tokenMs } from "@/lib/motion";
import { ConsentText } from "./account/consent-checkbox";
import { Button } from "./ui/button";
import { Checkbox } from "./ui/field";

// Hộp hỏi đồng ý Chính sách mua hàng và Chính sách bảo mật trước lần thêm vào giỏ đầu tiên trên trình duyệt này
// (withConsent ở lib/consent.ts). Gắn một lần ở root layout. Dùng <dialog> gốc: showModal giữ focus trong hộp,
// Esc đóng, nền sau không bấm được. Điện thoại hiện dạng sheet đáy màn, từ 640px là hộp giữa màn hình
export function ConsentDialog() {
  const open = useConsentRequest();
  return open ? <Dialog /> : null;
}

function Dialog() {
  const ref = useRef<HTMLDialogElement>(null);
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState("");
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  // Lúc ra: fade --d-base rồi mới gỡ (anchi-motion, modal giữa màn hình)
  function close(after: () => void) {
    if (closing) return;
    setClosing(true);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(after, reduced ? 0 : tokenMs("--d-base", 240));
  }

  function accept() {
    if (!checked) {
      setError("Bạn tích ô đồng ý để thêm vào giỏ nhé.");
      return;
    }
    close(acceptConsentRequest);
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="dong-y-tieu-de"
      aria-describedby="dong-y-mo-ta"
      onCancel={(event) => {
        event.preventDefault();
        close(dismissConsentRequest);
      }}
      onClick={(event) => event.target === event.currentTarget && close(dismissConsentRequest)}
      className={`mx-0 mt-auto mb-0 w-full max-w-none rounded-t-3xl bg-surface text-ink shadow-e4 transition-[opacity,scale] backdrop:bg-(--scrim) motion-reduce:transition-none sm:m-auto sm:max-w-md sm:rounded-3xl ${
        closing ? "opacity-0 duration-(--d-base) ease-(--ease-exit)" : "duration-(--d-modal) ease-(--ease-ios) starting:scale-96 starting:opacity-0"
      }`}
    >
      <div className="flex flex-col gap-4 px-6 pt-6 pb-[max(24px,env(safe-area-inset-bottom))]">
        <h2 id="dong-y-tieu-de" className="font-serif text-2xl leading-tight">
          Trước khi thêm vào giỏ
        </h2>
        <p id="dong-y-mo-ta" className="text-ink-2">
          Lần đầu ghé An Chi, bạn đọc qua chính sách mua hàng và cách shop dùng thông tin của bạn nhé. Shop chỉ hỏi một lần trên trình duyệt này.
        </p>
        <div>
          <Checkbox
            checked={checked}
            onChange={(e) => {
              setChecked(e.target.checked);
              if (e.target.checked) setError("");
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "loi-dong-y-gio" : undefined}
            label={<ConsentText />}
          />
          {error && (
            <p id="loi-dong-y-gio" role="alert" className="text-sm text-err">
              {error}
            </p>
          )}
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="text" onClick={() => close(dismissConsentRequest)} className="self-center sm:self-auto sm:px-4">
            Để sau
          </Button>
          <Button onClick={accept}>Đồng ý và thêm vào giỏ</Button>
        </div>
      </div>
    </dialog>
  );
}
