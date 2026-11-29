import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/account/login-form";
import { PageFrame, PageHeader } from "@/components/ui/layout";
import { getStore } from "@/lib/api";
import { accountHref, safeNext } from "@/lib/links";
import { privateMeta } from "@/lib/seo";
import { sessionToken } from "@/lib/session";

export const metadata: Metadata = { title: "Đăng nhập", ...privateMeta };

type Props = { searchParams: Promise<{ tiep?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  const { tiep } = await searchParams;
  const next = safeNext(tiep, accountHref);
  if (await sessionToken()) redirect(next);
  const store = await getStore();

  return (
    <PageFrame>
      <PageHeader title="Đăng nhập" desc="Đăng nhập để xem lại đơn đã đặt và điền sẵn địa chỉ khi đặt hàng." />
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-6">
        <div className="lg:col-span-6">
          <LoginForm next={next} />
        </div>
        <aside className="text-ink-2 lg:col-span-5 lg:col-start-8">
          <p className="font-medium text-ink">Không bắt buộc có tài khoản</p>
          <p className="mt-2">Bạn vẫn đặt hàng được khi chưa đăng nhập. Đơn đã đặt tra cứu được bằng mã đơn và số điện thoại.</p>
          <p className="mt-6 font-medium text-ink">Quên mật khẩu</p>
          <p className="mt-2">
            {/* Chưa có SMS, email: shop xác nhận đúng chủ số rồi gửi mật khẩu tạm (CMS > Khách hàng) */}
            Bạn nhắn shop từ chính số điện thoại đã đăng ký
            {store.zaloUrl ? (
              <>
                {" qua "}
                <a href={store.zaloUrl} target="_blank" rel="noopener noreferrer" className="text-wood underline underline-offset-4">Zalo</a>
              </>
            ) : store.phone ? (
              <>
                {" hoặc gọi "}
                <a href={`tel:${store.phone}`} className="text-wood underline underline-offset-4">{store.phone}</a>
              </>
            ) : null}
            , shop sẽ gửi mật khẩu tạm để bạn đăng nhập.
          </p>
        </aside>
      </div>
    </PageFrame>
  );
}
