import Link from "next/link";
import { cache } from "react";
import { AddToCart } from "@/components/add-to-cart";
import { ProductMedia } from "@/components/box3d/product-media";
import { LaunchTag, ProductLaunchPanel, SalesGate } from "@/components/launch/launch-notice";
import { MarketplaceLinks } from "@/components/marketplace-links";
import { OpenChatButton } from "@/components/open-chat-button";
import { ProductGrid } from "@/components/product-card";
import { ProductImage } from "@/components/product-image";
import { PageBreadcrumb } from "@/components/ui/page-breadcrumb";
import { PageFrame, Section } from "@/components/ui/layout";
import { Price } from "@/components/ui/price";
import { Tag } from "@/components/ui/tag";
import { TrackViewItem } from "@/components/track-view-item";
import { getProduct, getProducts, getStore } from "@/lib/api";
import { paragraphs } from "@/lib/content";
import { isPreLaunch, launchAtOf, launchIso } from "@/lib/launch";
import { categoryHref, policyHref, postHref, productHref, productModelHref } from "@/lib/links";
import { notFoundOrRedirect } from "@/lib/redirect";
import { absoluteImage, absoluteUrl, pageMeta, parseDayRange, safeJsonLd } from "@/lib/seo";
import { formatDate, formatVnd, site } from "@/lib/site";
import { getWarrantyHref } from "@/lib/terms";
import { notOrderableLabel } from "@/lib/product-status";

type Props = { params: Promise<{ slug: string }> };

// Không dựng sẵn lúc build; mỗi slug dựng ở lần xem đầu rồi cache theo revalidate của fetch
export function generateStaticParams() {
  return [];
}

const loadProduct = cache(async (slug: string) => {
  const product = await getProduct(slug);
  if (!product) return notFoundOrRedirect(productHref(slug));
  return product;
});

// Chưa có ảnh thật hoặc mô tả thì là trang mỏng, chưa cho index. Tắt "Hiện trên Google" ở CMS cũng vậy
function isNoindex(product: Awaited<ReturnType<typeof loadProduct>>) {
  return product.noindex || product.images.length === 0 || !product.description;
}

export async function generateMetadata({ params }: Props) {
  const product = await loadProduct((await params).slug);
  return pageMeta({
    title: product.metaTitle ?? product.name,
    description:
      product.metaDescription ??
      ([product.summary, product.description].filter(Boolean).join(" ") ||
        `${product.name}, giá ${formatVnd(product.priceVnd)}.`),
    path: productHref(product.slug),
    noindex: isNoindex(product),
    // Ảnh chia sẻ riêng đặt ở CMS, trống thì dùng ảnh chính của sản phẩm
    image: product.ogImageUrl ?? product.images[0]?.url,
    ogTitle: product.ogTitle,
    ogDescription: product.ogDescription,
  });
}

export default async function ProductPage({ params }: Props) {
  const product = await loadProduct((await params).slug);
  const [related, store, warrantyHref] = await Promise.all([
    getProducts({ category: product.category.slug, exclude: product.slug, limit: 4 }),
    getStore(),
    getWarrantyHref(),
  ]);

  const url = absoluteUrl(productHref(product.slug));
  const crumbs = [
    { name: "Trang chủ", href: "/" },
    { name: product.category.name, href: categoryHref(product.category.slug) },
    { name: product.name, href: productHref(product.slug) },
  ];
  const specs = [...(product.origin ? [{ label: "Xuất xứ", value: product.origin }] : []), ...(product.specs ?? [])];
  const { flatFeeVnd, freeFromVnd, eta } = store.shipping;
  const shippingVnd = freeFromVnd !== null && product.priceVnd >= freeFromVnd ? 0 : flatFeeVnd;
  const transitDays = parseDayRange(eta);
  const returnDays = parseDayRange(store.returnPolicy)?.max;
  const launchAt = launchAtOf(store);
  const preLaunch = isPreLaunch(launchAt);
  // Sắp ra mắt, tạm ngừng: hiện trên web nhưng chưa nhận đặt
  const notOrderable = notOrderableLabel(product.status);
  // Google bắt buộc có ảnh cho Product. Trang mỏng (chưa ảnh hoặc mô tả) đang noindex nên không xuất schema
  const jsonLd = isNoindex(product)
    ? null
    : {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.name,
        description: product.description ?? product.summary ?? undefined,
        image: product.images.map((image) => absoluteImage(image.url)),
        // id không đổi khi sửa slug, để Google và Merchant Center không coi là sản phẩm mới
        sku: product.id,
        brand: { "@type": "Brand", name: site.name },
        category: product.category.name,
        url,
        offers: {
          "@type": "Offer",
          url,
          price: product.priceVnd,
          priceCurrency: "VND",
          // Trước ngày mở bán chưa nhận đơn nên không khai InStock. Hết hàng vẫn đặt được (shop đóng gói theo đơn) nên là BackOrder.
          // Sắp ra mắt, tạm ngừng thì chưa mua được bằng bất kỳ cách nào: OutOfStock
          availability: notOrderable
            ? "https://schema.org/OutOfStock"
            : preLaunch
              ? "https://schema.org/PreOrder"
              : product.stock > 0
                ? "https://schema.org/InStock"
                : "https://schema.org/BackOrder",
          ...(preLaunch && !notOrderable ? { availabilityStarts: launchIso(launchAt) } : {}),
          seller: { "@type": "Organization", name: site.name },
          shippingDetails: {
            "@type": "OfferShippingDetails",
            shippingRate: { "@type": "MonetaryAmount", value: shippingVnd, currency: "VND" },
            shippingDestination: { "@type": "DefinedRegion", addressCountry: "VN" },
            ...(transitDays
              ? {
                  deliveryTime: {
                    "@type": "ShippingDeliveryTime",
                    handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 1, unitCode: "DAY" },
                    transitTime: { "@type": "QuantitativeValue", minValue: transitDays.min, maxValue: transitDays.max, unitCode: "DAY" },
                  },
                }
              : {}),
          },
          // Chỉ khai khi chính sách trên CMS ghi số ngày, khớp trang /chinh-sach
          ...(returnDays
            ? {
                hasMerchantReturnPolicy: {
                  "@type": "MerchantReturnPolicy",
                  applicableCountry: "VN",
                  returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
                  merchantReturnDays: returnDays,
                  returnMethod: "https://schema.org/ReturnByMail",
                  merchantReturnLink: absoluteUrl(policyHref),
                },
              }
            : {}),
        },
      };

  const prose = "max-w-[68ch] space-y-4 leading-[1.75]";
  const h2 = "mb-4 font-serif text-[clamp(28px,3.2vw,40px)] leading-[1.12]";

  return (
    <PageFrame>
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />}
      <TrackViewItem slug={product.slug} name={product.name} priceVnd={product.priceVnd} />
      <PageBreadcrumb crumbs={crumbs} />

      {/* Mẫu Shop: ảnh 7 cột, khối mua 5 cột dính khi cuộn. Ảnh chính, giá, nút mua không có hiệu ứng lúc tải */}
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-6">
        <div className="lg:col-span-7">
          {product.model3d || product.modelFile ? (
            <ProductMedia model={product.model3d} glbUrl={product.modelFile ? productModelHref(product.slug, product.modelFile.updatedAt) : null} name={product.name}>
              <ProductImage image={product.images[0]} alt={product.name} sizes="(min-width: 960px) 680px, 100vw" priority />
            </ProductMedia>
          ) : (
            <ProductImage image={product.images[0]} alt={product.name} sizes="(min-width: 960px) 680px, 100vw" priority />
          )}
        </div>

        <div className="flex flex-col gap-5 lg:sticky lg:top-[calc(var(--header-h)+24px)] lg:col-span-5 lg:self-start">
          <div>
            <Link href={categoryHref(product.category.slug)} className="text-sm text-ink-3 hover:text-wood">
              {product.category.name}
            </Link>
            <h1 className="mt-1 font-serif text-[clamp(32px,4vw,48px)] leading-[1.1]">{product.name}</h1>
            {product.summary && <p className="mt-3 text-lg text-ink-2">{product.summary}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Price value={product.priceVnd} compareAt={product.compareAtPriceVnd} size="page" />
            {/* Không có nhãn hết hàng: kho 0 vẫn đặt được, đơn thành đơn chờ chuẩn bị */}
            {notOrderable ? (
              <Tag tone="wood">{notOrderable}</Tag>
            ) : (
              <SalesGate waiting={<LaunchTag />}>{product.stock > 0 && <Tag tone="ok">Còn hàng</Tag>}</SalesGate>
            )}
          </div>
          {notOrderable ? (
            // Chưa nhận đặt, kể cả đặt chờ: API báo COMING_SOON, PAUSED nếu món này vẫn nằm trong giỏ
            <div className="flex flex-col items-start gap-3 rounded-3xl bg-surface p-5">
              <p className="text-ink-2">
                {product.status === "COMING_SOON"
                  ? "Sản phẩm sắp ra mắt, shop chưa nhận đặt. Bạn nhắn shop để được báo ngay khi có hàng."
                  : "Shop đang tạm ngừng nhận đặt sản phẩm này. Bạn nhắn shop để được báo khi bán lại."}
              </p>
              <OpenChatButton>Nhắn shop</OpenChatButton>
            </div>
          ) : (
            <SalesGate waiting={<ProductLaunchPanel>{store.preorderEnabled !== false && <AddToCart slug={product.slug} />}</ProductLaunchPanel>}>
              <AddToCart slug={product.slug} />
            </SalesGate>
          )}
          {/* Phí giao 0 thường là shop chưa điền ở CMS, không ghi là miễn phí */}
          {(flatFeeVnd > 0 || eta) && (
            <p className="text-sm text-ink-2">
              {[
                flatFeeVnd > 0 && `Phí giao ${formatVnd(flatFeeVnd)}${freeFromVnd ? `, miễn phí cho đơn từ ${formatVnd(freeFromVnd)}` : ""}`,
                eta && `Giao trong ${eta}`,
              ]
                .filter(Boolean)
                .join(". ")}
              .
            </p>
          )}
          <div className="border-t border-line pt-5">
            <p className="mb-2 text-sm text-ink-2">Bạn quen mua trên sàn? Sản phẩm này cũng có tại:</p>
            <MarketplaceLinks shopeeUrl={product.shopeeUrl} tiktokUrl={product.tiktokUrl} medium="san-pham" content={product.slug} />
          </div>
        </div>
      </div>

      <div className="mt-16 grid gap-10 lg:mt-20 lg:grid-cols-12 lg:gap-6">
        <div className="flex flex-col gap-10 lg:col-span-8">
          {specs.length > 0 && (
            <section aria-labelledby="thong-so">
              <h2 id="thong-so" className={h2}>
                Thông số
              </h2>
              <dl className="divide-y divide-line rounded-3xl border border-edge bg-surface">
                {specs.map((spec) => (
                  <div key={spec.label} className="grid grid-cols-[minmax(120px,40%)_1fr] gap-4 px-4 py-3 text-sm">
                    <dt className="text-ink-3">{spec.label}</dt>
                    <dd>{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          {product.description && (
            <section aria-labelledby="mo-ta">
              <h2 id="mo-ta" className={h2}>
                Mô tả
              </h2>
              <div className={prose}>
                {paragraphs(product.description).map((text) => (
                  <p key={text}>{text}</p>
                ))}
              </div>
            </section>
          )}
          {product.usage && (
            <section aria-labelledby="cach-dung">
              <h2 id="cach-dung" className={h2}>
                Cách dùng và bảo quản
              </h2>
              <div className={prose}>
                {paragraphs(product.usage).map((text) => (
                  <p key={text}>{text}</p>
                ))}
              </div>
            </section>
          )}
          <section aria-labelledby="giao-hang">
            <h2 id="giao-hang" className={h2}>
              Giao hàng và đổi trả
            </h2>
            <ul className="max-w-[68ch] list-disc space-y-2 pl-5 leading-[1.75]">
              <li>Giao toàn quốc trong {eta}.</li>
              <li>
                Phí giao {formatVnd(flatFeeVnd)}
                {freeFromVnd ? `, miễn phí cho đơn từ ${formatVnd(freeFromVnd)}` : ""}.
              </li>
              {store.returnPolicy && <li>{store.returnPolicy}</li>}
              <li>Đổi, trả miễn phí khi giao sai mẫu, sai kích thước, gãy vỡ do vận chuyển hoặc ẩm mốc khi mở hộp. Bạn quay video lúc mở gói hàng giúp shop.</li>
            </ul>
            <p className="mt-3 leading-[1.75]">
              Chi tiết ở{" "}
              <Link href={`${policyHref}#doi-tra`} className="underline underline-offset-4 hover:text-wood">
                Chính sách mua hàng
              </Link>
              {warrantyHref && (
                <>
                  {" "}
                  và{" "}
                  <Link href={warrantyHref} className="underline underline-offset-4 hover:text-wood">
                    Chính sách bảo hành
                  </Link>
                </>
              )}
              .
            </p>
          </section>
        </div>

        {product.posts.length > 0 && (
          <aside aria-labelledby="bai-lien-quan" className="lg:col-span-4">
            <h2 id="bai-lien-quan" className="mb-4 font-serif text-2xl leading-tight">
              Bài viết liên quan
            </h2>
            <ul className="flex flex-col gap-3">
              {product.posts.map((post) => (
                <li key={post.slug}>
                  <Link href={postHref(post.slug)} className="block rounded-2xl border border-edge bg-surface p-4 hover:border-wood">
                    <span className="font-medium">{post.title}</span>
                    <span className="mt-1 block text-[13px] text-ink-3">{formatDate(post.publishedAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>

      {related.data.length > 0 && (
        <Section title={`${product.category.name} khác`} id="san-pham-lien-quan">
          <ProductGrid products={related.data} />
        </Section>
      )}
    </PageFrame>
  );
}
