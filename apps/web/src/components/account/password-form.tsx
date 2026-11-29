"use client";

import { useRef, useState, type FormEvent } from "react";
import { Button } from "../ui/button";
import { Field, Input } from "../ui/field";
import { showToast } from "../ui/toast";

type Values = { currentPassword: string; newPassword: string };
const empty: Values = { currentPassword: "", newPassword: "" };

// Đổi mật khẩu, nhất là sau khi shop gửi mật khẩu tạm
export function PasswordForm() {
  const [values, setValues] = useState<Values>(empty);
  const [errors, setErrors] = useState<Partial<Record<keyof Values, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const inFlight = useRef(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (inFlight.current) return;
    const found: typeof errors = {};
    if (!values.currentPassword) found.currentPassword = "Nhập mật khẩu đang dùng.";
    if (values.newPassword.length < 8) found.newPassword = "Mật khẩu mới cần ít nhất 8 ký tự.";
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    inFlight.current = true;
    setSubmitting(true);
    try {
      const res = await fetch("/api/account/password", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(values) }).catch(() => null);
      const json = res ? await res.json().catch(() => ({})) : {};
      if (res?.ok) {
        setValues(empty);
        showToast({ title: "Đã đổi mật khẩu", desc: "Lần đăng nhập sau dùng mật khẩu mới." });
        return;
      }
      if (json.code === "BAD_PASSWORD") setErrors({ currentPassword: json.error });
      else showToast({ type: "error", title: "Chưa đổi được mật khẩu", desc: json.error ?? "Không gửi được. Bạn thử lại." });
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4 rounded-3xl border border-edge bg-surface p-5 md:p-6">
      <h2 className="font-serif text-2xl leading-tight">Đổi mật khẩu</h2>
      <Field label="Mật khẩu đang dùng" error={errors.currentPassword}>
        <Input type="password" value={values.currentPassword} onChange={(e) => setValues({ ...values, currentPassword: e.target.value })} disabled={submitting} autoComplete="current-password" />
      </Field>
      <Field label="Mật khẩu mới" hint="Ít nhất 8 ký tự." error={errors.newPassword}>
        <Input type="password" value={values.newPassword} onChange={(e) => setValues({ ...values, newPassword: e.target.value })} disabled={submitting} autoComplete="new-password" />
      </Field>
      <div className="mt-2">
        <Button type="submit" variant="outline" loading={submitting}>
          Đổi mật khẩu
        </Button>
      </div>
    </form>
  );
}
