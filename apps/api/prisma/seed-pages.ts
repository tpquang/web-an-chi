import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { PageFormat, PublishStatus, type PrismaClient } from "../src/generated/prisma/client.js";
import { sanitizePageHtml } from "../src/lib/html.js";

// Văn bản dạng HTML (Page.format = HTML) chép từ docs/policy/*.docx: quy định, hợp đồng mẫu, quyết định ban hành
// chương trình cộng tác viên. Nội dung ở seed-pages/<slug>.html, sửa tiếp ở CMS > Trang nội dung.
// Chỉ tạo khi slug chưa có, không ghi đè bản shop đã sửa, nên chạy trên production được:
// seed.ts gọi mỗi lần seed, scripts/update.sh gọi qua `npm run db:seed:pages`.
// Chỗ "…" trong văn bản (số, ngày hiệu lực, phiên bản) là ô trống chủ shop chưa điền
const PAGES = [
  {
    slug: "quy-dinh-cong-tac-vien",
    title: "Quy định cộng tác viên bán hàng",
    summary: "Điều kiện tham gia, hoa hồng 8%, cách ghi nhận đơn, đối soát, thanh toán và trách nhiệm của cộng tác viên và An Chi.",
    position: 10,
    focusKeyword: "quy định cộng tác viên",
    metaTitle: "Quy định cộng tác viên bán hàng",
    metaDescription:
      "Quy định cộng tác viên bán hàng Trầm hương An Chi: điều kiện tham gia, hoa hồng 8%, ghi nhận đơn, đối soát, thanh toán hằng tháng và trách nhiệm hai bên.",
    noindex: false,
  },
  {
    slug: "hop-dong-cong-tac-vien",
    title: "Hợp đồng cộng tác viên bán hàng",
    summary: "Bản mẫu hợp đồng An Chi ký với từng cộng tác viên. Thông tin hai bên điền khi ký.",
    position: 11,
    focusKeyword: "hợp đồng cộng tác viên",
    metaTitle: "Mẫu hợp đồng cộng tác viên bán hàng",
    metaDescription:
      "Mẫu hợp đồng hợp tác cộng tác viên bán hàng Trầm hương An Chi: phạm vi hợp tác, hoa hồng, đối soát và thanh toán, thuế, bảo mật dữ liệu, chấm dứt hợp đồng.",
    // Bản mẫu còn ô trống, không đáng lên Google
    noindex: true,
  },
  {
    slug: "quyet-dinh-cong-tac-vien",
    title: "Quyết định ban hành quy định cộng tác viên",
    summary: "Quyết định ban hành Quy định chính sách và cơ chế hợp tác cộng tác viên bán hàng Trầm hương An Chi.",
    position: 12,
    focusKeyword: "quyết định cộng tác viên",
    metaTitle: "Quyết định ban hành quy định cộng tác viên",
    metaDescription:
      "Quyết định của Trầm hương An Chi ban hành Quy định chính sách và cơ chế hợp tác cộng tác viên bán hàng: hoa hồng 8%, không đặt cọc, không doanh số tối thiểu.",
    noindex: true,
  },
];

export async function seedHtmlPages(prisma: PrismaClient) {
  let created = 0;
  for (const page of PAGES) {
    if (await prisma.page.findUnique({ where: { slug: page.slug }, select: { id: true } })) continue;
    const content = sanitizePageHtml(readFileSync(new URL(`./seed-pages/${page.slug}.html`, import.meta.url), "utf8"));
    await prisma.page.create({
      data: { ...page, content, format: PageFormat.HTML, status: PublishStatus.PUBLISHED, showInFooter: true },
    });
    created++;
  }
  return created;
}

// Chạy riêng: npm run db:seed:pages -w @an-chi/api
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await import("dotenv/config");
  const { PrismaPg } = await import("@prisma/adapter-pg");
  const { PrismaClient } = await import("../src/generated/prisma/client.js");
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
  try {
    console.log(`Trang HTML: tạo mới ${await seedHtmlPages(prisma)}/${PAGES.length}, trang đã có giữ nguyên.`);
  } finally {
    await prisma.$disconnect();
  }
}
