import Link from "next/link";
import type { ContentPageLink, Store } from "@/lib/api";
import { contentPageHref, shopProfileUrl } from "@/lib/links";
import { footerNav } from "@/lib/nav";
import { site } from "@/lib/site";
import { BrandLogo } from "./brand-mark";
import { MarketplaceLinks } from "./marketplace-links";
import { PageFrame } from "./ui/layout";

// Zalo OA và fanpage đi qua redirect /zalo, /facebook (next.config.ts) để đổi link chỉ sửa một chỗ
const socialLinks = [
  { href: "/zalo", label: "Zalo Official Account" },
  { href: "/facebook", label: "Fanpage Facebook" },
];

// minimal: giỏ và thanh toán không có link dẫn ra ngoài theo anchi-growth luật 4
// pages: trang tự soạn bật "Hiện ở cuối trang" trong CMS, nối sau các link cố định
export function SiteFooter({ store, pages = [], minimal }: { store: Store | null; pages?: Pick<ContentPageLink, "title" | "slug">[]; minimal?: boolean }) {
  const shopeeUrl = shopProfileUrl(store?.shopeeUrl);
  const tiktokUrl = shopProfileUrl(store?.tiktokUrl);
  const links = [...footerNav, ...pages.map((page) => ({ href: contentPageHref(page.slug), label: page.title }))];
  return (
    <footer className="mt-24 pb-[max(24px,env(safe-area-inset-bottom))] text-sm">
      <PageFrame>
        <div className="grid gap-8 rounded-3xl border border-edge bg-surface p-6 md:grid-cols-3 md:p-10">
          <div>
            <BrandLogo className="text-3xl text-brand" />
            <p className="mt-3 max-w-[32ch] text-ink-2">Nụ trầm, nhang trầm và vòng tay trầm hương cho những phút chậm lại. Giao hàng toàn quốc.</p>
            {store && (
              <address className="mt-4 flex flex-col gap-1 not-italic text-ink-2">
                {store.address && <span>{store.address}</span>}
                {store.phone && (
                  <a href={`tel:${store.phone.replace(/\s/g, "")}`} className="hover:text-wood">
                    Điện thoại: {store.phone}
                  </a>
                )}
                {store.email && (
                  <a href={`mailto:${store.email}`} className="hover:text-wood">
                    Email: {store.email}
                  </a>
                )}
                {store.openingHours && <span>Giờ làm việc: {store.openingHours}</span>}
              </address>
            )}
          </div>
          <nav aria-label="Liên kết cuối trang">
            <ul className="flex flex-col">
              {links.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="inline-flex min-h-11 items-center hover:text-wood">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          {!minimal && (
            <div className="flex flex-col gap-8">
              <div>
                <p className="font-serif text-lg">Kết nối với An Chi</p>
                <ul className="mt-2 flex flex-col">
                  {socialLinks.map((item) => (
                    <li key={item.href}>
                      <a href={item.href} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center hover:text-wood">
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
              {(shopeeUrl || tiktokUrl) && (
                <div>
                  <p className="font-serif text-lg">An Chi trên sàn thương mại</p>
                  <MarketplaceLinks
                    shopeeUrl={shopeeUrl}
                    tiktokUrl={tiktokUrl}
                    medium="footer"
                    content="gian-hang"
                    className="mt-3"
                  />
                </div>
              )}
            </div>
          )}
        </div>
        <p className="mt-6 px-2 text-ink-3">
          © {new Date().getFullYear()} {site.name}
        </p>
      </PageFrame>
    </footer>
  );
}
