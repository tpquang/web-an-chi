"use client";

import { useSyncExternalStore } from "react";
import { PRIVACY_VERSION } from "./privacy";

// Đồng ý Chính sách mua hàng và Chính sách bảo mật (Luật 91/2025/QH15: phải là hành động rõ ràng, không tích sẵn).
// Khách đồng ý ở lần đầu trong ba chỗ: đăng nhập hoặc tạo tài khoản (gồm nút Google), hoặc lần đầu thêm vào giỏ.
//
// - checked: ô đồng ý đang tích trên trang. Chỉ trong bộ nhớ, tải lại trang thì về chưa tích. Form số điện thoại và
//   nút Google trên cùng trang dùng chung một ô nên không phải tích hai lần.
// - remembered: trình duyệt này đã đồng ý bản chính sách hiện hành (localStorage). Chỉ dùng để không hỏi lại khi
//   thêm vào giỏ; bằng chứng đồng ý thật nằm ở tài khoản khách (API ghi privacyConsent khi đăng nhập, đặt hàng)

const STORAGE_KEY = "anchi-consent";
// id của ô đồng ý trong form đăng nhập, tạo tài khoản: nút Google đưa focus về đây khi khách chưa tích
export const CONSENT_INPUT_ID = "dong-y-chinh-sach";

export const CONSENT_ERROR = "Bạn tích ô đồng ý chính sách để tiếp tục nhé.";

let checked = false;
let error = "";
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function setConsentChecked(next: boolean) {
  if (checked === next) return;
  checked = next;
  if (next) error = "";
  emit();
}

// Lỗi hiện ngay dưới ô đồng ý. Gọi không tham số để xoá
export function setConsentError(message = "") {
  if (error === message) return;
  error = message;
  emit();
}

// Chưa tích: hiện lỗi dưới ô, đưa focus về ô và trả false
export function requireConsent() {
  if (checked) return true;
  setConsentError(CONSENT_ERROR);
  const input = document.getElementById(CONSENT_INPUT_ID);
  input?.focus();
  input?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  return false;
}

export function useConsentChecked() {
  return useSyncExternalStore(subscribe, () => checked, () => false);
}

export function useConsentError() {
  return useSyncExternalStore(subscribe, () => error, () => "");
}

export function consentRemembered() {
  try {
    return localStorage.getItem(STORAGE_KEY) === PRIVACY_VERSION;
  } catch {
    return false;
  }
}

export function rememberConsent() {
  try {
    localStorage.setItem(STORAGE_KEY, PRIVACY_VERSION);
  } catch {
    // Trình duyệt chặn lưu: lần thêm vào giỏ sau hỏi lại, không sao
  }
}

// ---- Hộp hỏi đồng ý trước lần thêm vào giỏ đầu tiên (components/consent-dialog.tsx gắn ở root layout)
let pending: (() => void) | null = null;
const dialogListeners = new Set<() => void>();
const emitDialog = () => dialogListeners.forEach((listener) => listener());

// Đã đồng ý (trên trình duyệt này hoặc đang đăng nhập) thì chạy ngay, chưa thì mở hộp hỏi và chạy sau khi khách đồng ý
export function withConsent(action: () => void) {
  const signedIn = document.cookie.split("; ").some((part) => part === "anchi-signed-in=1");
  if (signedIn || consentRemembered()) return action();
  pending = action;
  emitDialog();
}

export function useConsentRequest() {
  return useSyncExternalStore(
    (listener) => {
      dialogListeners.add(listener);
      return () => dialogListeners.delete(listener);
    },
    () => pending !== null,
    () => false,
  );
}

export function acceptConsentRequest() {
  const action = pending;
  pending = null;
  rememberConsent();
  emitDialog();
  action?.();
}

export function dismissConsentRequest() {
  pending = null;
  emitDialog();
}
