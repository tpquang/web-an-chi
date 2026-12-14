import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { site } from "./site";

// Escape "<" để chuỗi như "</script>" trong tên sản phẩm không thoát khỏi thẻ script
export function safeJsonLd(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function absoluteUrl(path: string) {
  return `${site.url}${path}`;
}

// Ảnh trong JSON-LD phải là URL tuyệt đối; ảnh từ CDN đã tuyệt đối thì giữ nguyên
export function absoluteImage(url: string) {
  return /^https?:\/\//.test(url) ? url : absoluteUrl(url);
}

export const defaultOgImage = "/brand/default-og.png";

// Logo trong JSON-LD phải là ảnh raster vuông (Google không nhận SVG), tối thiểu 112×112
export const logoLdUrl = absoluteUrl("/brand/logo-square.png");

// Đơn vị đăng nội dung dùng chung cho Article và Product
export const publisherLd = {
  "@type": "Organization",
  name: site.name,
  url: absoluteUrl("/"),
  logo: { "@type": "ImageObject", url: logoLdUrl, width: 512, height: 512 },
};

// Cắt theo ranh giới từ, tối đa 158 ký tự
export function clampDescription(text: string, max = 158) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,.;:\s]+$/, "")}…`;
}

type PageMeta = {
  title: string;
  description?: string | null;
  path: string;
  noindex?: boolean;
  // Tiêu đề trùng tên site thì không gắn hậu tố
  absoluteTitle?: boolean;
  image?: string | null;
  // Chữ khi chia sẻ mạng xã hội, đặt ở CMS. Trống thì dùng title, description
  ogTitle?: string | null;
  ogDescription?: string | null;
};

// Bỏ đuôi thương hiệu người soạn tự gõ ("| An Chi", "– Trầm Hương An Chi") vì layout đã gắn "| Trầm Hương An Chi"
const brandSuffix = new RegExp(`\\s*[|–—-]\\s*(?:${site.name}|${site.shortName})\\s*$`, "i");

// Title từ CMS có thể thừa khoảng trắng hoặc đã có tên shop. Có tên shop ở giữa thì giữ nguyên, không gắn hậu tố nữa
function siteTitle(raw: string, absolute?: boolean): Metadata["title"] {
  const title = raw.replace(/\s+/g, " ").trim();
  if (absolute) return { absolute: title };
  const stripped = title.replace(brandSuffix, "");
  if (stripped.toLowerCase().includes(site.name.toLowerCase())) return { absolute: stripped };
  return stripped;
}

export function pageMeta({ title, description, path, noindex, absoluteTitle, image, ogTitle, ogDescription }: PageMeta): Metadata {
  const desc = description ? clampDescription(description) : undefined;
  const ogDesc = ogDescription ? clampDescription(ogDescription, 200) : desc;
  return {
    title: siteTitle(title, absoluteTitle),
    description: desc,
    alternates: { canonical: absoluteUrl(path) },
    robots: noindex || !site.indexable ? { index: false, follow: true } : undefined,
    openGraph: {
      title: ogTitle || title,
      description: ogDesc,
      url: absoluteUrl(path),
      // Chỉ ảnh mặc định biết chắc cỡ 1200×630; ảnh tải lên thì để mạng xã hội tự đọc cỡ
      images: [image ? { url: image } : { url: defaultOgImage, width: 1200, height: 630 }],
    },
    // Ảnh lớn khi chia sẻ lên X và các ứng dụng đọc thẻ twitter:*
    twitter: { card: "summary_large_image", title: ogTitle || title, description: ogDesc, images: [image || defaultOgImage] },
  };
}

export const privateMeta: Metadata = { robots: { index: false, follow: false } };

// ?trang=N: chữ số dương, trang 1 viết tường minh thì coi là URL khác nên trả 404
export function parsePage(value: string | string[] | undefined) {
  if (value === undefined) return 1;
  if (typeof value !== "string" || !/^[1-9]\d{0,3}$/.test(value) || value === "1") notFound();
  return Number(value);
}

// Đọc khoảng ngày từ chữ CMS như "2–4 ngày làm việc" hay "Đổi trả trong 7 ngày". Không đọc được thì null,
// schema bỏ trường đó thay vì đoán
export function parseDayRange(text: string | null | undefined): { min: number; max: number } | null {
  const match = text?.match(/(\d+)\s*(?:[-–]\s*(\d+)\s*)?ngày/);
  if (!match) return null;
  const min = Number(match[1]);
  return { min, max: match[2] ? Number(match[2]) : min };
}

// Địa chỉ CMS ghi một dòng kiểu "Thôn Tùng Ngọc, Xã Hương Khê, Tỉnh Hà Tĩnh". Tách phần cuối thành tỉnh, phần áp cuối thành
// xã/huyện để Google hiểu vị trí cửa hàng. Ít hơn 3 phần thì giữ cả dòng làm streetAddress, không đoán
export function postalAddressLd(address: string) {
  const parts = address.split(",").map((part) => part.trim()).filter(Boolean);
  const base = { "@type": "PostalAddress", addressCountry: "VN" };
  if (parts.length < 3) return { ...base, streetAddress: address.trim() };
  const strip = (part: string) => part.replace(/^(tỉnh|thành phố|tp\.?|xã|phường|thị trấn|huyện|quận|thị xã)\s+/i, "");
  return {
    ...base,
    streetAddress: parts.slice(0, -2).join(", "),
    addressLocality: strip(parts[parts.length - 2]),
    addressRegion: strip(parts[parts.length - 1]),
  };
}

export type Crumb ={ name: string; href: string };

export function breadcrumbJsonLd(crumbs: Crumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.href),
    })),
  };
}
