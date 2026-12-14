import { HomeBanner } from "@/components/home/home-banner";
import { IntroSlider } from "@/components/home/intro-slider";
import { ArrowRightIcon } from "@/components/icons";
import { HomeLaunch } from "@/components/launch/launch-notice";
import { PostGrid } from "@/components/post-card";
import { ProductGrid } from "@/components/product-card";
import { Button } from "@/components/ui/button";
import { PageFrame, Section } from "@/components/ui/layout";
import { getHome, getPosts, getProducts, getStore } from "@/lib/api";
import { isPreLaunch, launchAtOf } from "@/lib/launch";
import { postsHref, productsHref, shopProfileUrl } from "@/lib/links";
import { staticPageMeta } from "@/lib/page-seo";
import { absoluteUrl, logoLdUrl, postalAddressLd, safeJsonLd } from "@/lib/seo";
import { site } from "@/lib/site";

// Tiêu đề, mô tả sửa ở CMS > Cài đặt SEO. Cụm chính "trầm hương tự nhiên" kèm vùng nguyên liệu, theo docs/web/seo/keyword-map.md
export function generateMetadata() {
  return staticPageMeta("home", "/");
}

// Năm khối theo thứ tự: banner, sản phẩm nổi bật, slide giới thiệu, bài viết nổi bật, footer (ở layout).
// Banner và slide cấu hình ở CMS. Sản phẩm tối đa 4, bài viết tối đa 3, giới hạn kiểm ở API.
export default async function HomePage() {
  const [home, featured, featuredPosts, store] = await Promise.all([
    getHome(),
    getProducts({ featured: true, limit: 4 }),
    getPosts({ featured: true, limit: 3 }),
    getStore(),
  ]);
  // Chưa chọn bài nổi bật thì hiện bài mới nhất, để khối không trống
  const posts = featuredPosts.data.length > 0 ? featuredPosts : await getPosts({ limit: 3 });

  const jsonLd = [
    {
      "@context": "https://schema.org",
      // Có địa chỉ thì khai thêm Store để Google nối với cửa hàng ở Hương Khê (tìm kiếm địa phương)
      "@type": store.address ? ["Organization", "Store"] : "Organization",
      name: site.name,
      url: absoluteUrl("/"),
      description: site.description,
      areaServed: "VN",
      ...(store.phone ? { telephone: store.phone } : {}),
      ...(store.email ? { email: store.email } : {}),
      ...(store.address
        ? { address: postalAddressLd(store.address), image: logoLdUrl }
        : {}),
      ...(store.phone
        ? { contactPoint: { "@type": "ContactPoint", telephone: store.phone, contactType: "customer service", areaServed: "VN", availableLanguage: "vi" } }
        : {}),
      logo: logoLdUrl,
      // Chỉ trang của shop: link tìm kiếm, trang chủ của sàn bị shopProfileUrl bỏ
      sameAs: [
        ...new Set(
          [...site.socialProfiles, store.facebookUrl, store.zaloUrl, store.youtubeUrl, store.tiktokUrl, store.shopeeUrl]
            .map(shopProfileUrl)
            .filter((url): url is string => url !== null),
        ),
      ],
    },
    { "@context": "https://schema.org", "@type": "WebSite", name: site.name, alternateName: site.shortName, url: absoluteUrl("/"), inLanguage: "vi" },
  ];

  const seeAll = (href: string, label: string) => (
    <Button href={href} variant="outline">
      {label}
      <ArrowRightIcon size={18} />
    </Button>
  );

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <PageFrame>
        <HomeBanner banner={home.banner} />
        <HomeLaunch />

        {/* Tạm ẩn tới ngày mở bán: trang sản phẩm đang chuyển về /countdown */}
        {!isPreLaunch(launchAtOf(store)) && featured.data.length > 0 && (
          <Section eyebrow="Sản phẩm nổi bật" title="Shop gợi ý cho bạn" id="noi-bat" action={seeAll(productsHref, "Xem tất cả sản phẩm")}>
            <ProductGrid products={featured.data} />
          </Section>
        )}

        {home.slides.length > 0 && <IntroSlider slides={home.slides} label="Giới thiệu trầm hương" />}

        {posts.data.length > 0 && (
          <Section eyebrow="Bài viết nổi bật" title="Chuyện nhỏ về trầm" id="bai-viet" action={seeAll(postsHref, "Xem tất cả bài viết")}>
            <PostGrid posts={posts.data} />
          </Section>
        )}
      </PageFrame>
    </>
  );
}
