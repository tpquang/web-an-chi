import { BrandLogo } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { PageFrame, PageHeader, Section } from "@/components/ui/layout";
import { getStore } from "@/lib/api";
import { aboutHref, postHref, productsHref } from "@/lib/links";
import { staticPageMeta } from "@/lib/page-seo";
import { formatVnd, site } from "@/lib/site";

// Tiêu đề, mô tả sửa ở CMS > Cài đặt SEO
export function generateMetadata() {
  return staticPageMeta("about", aboutHref);
}

// Chỉ nêu nguyên tắc và thông tin kiểm tra được, giọng nhẹ nhàng theo anchi-brand mục 3. Câu chuyện thương hiệu, nguồn hàng cụ thể chờ chủ shop cung cấp
const principles = [
  {
    title: "Nói rõ trước khi bạn mua",
    text: "Mỗi món đều ghi số lượng, quy cách và cách dùng. Thông tin nào shop chưa có căn cứ, shop để trống chứ không đoán.",
  },
  {
    title: "Không hứa hẹn quá lời",
    text: "Trầm là một khoảnh khắc thư giãn, không phải thuốc. Shop không quảng cáo trầm chữa bệnh, kích tài lộc hay giải hạn.",
  },
  {
    title: "Ảnh đúng món bạn nhận",
    text: "Ảnh sản phẩm là ảnh chụp chính món hàng đang bán. Món nào chưa có ảnh thật thì để ô trống, không dùng ảnh mạng.",
  },
  {
    title: "Giá thật, không chiêu trò",
    text: "Giá gạch ngang chỉ hiện khi shop đã thật sự bán ở giá đó. Không đếm ngược, không doạ hết hàng.",
  },
];

export default async function AboutPage() {
  const store = await getStore();
  const { flatFeeVnd, freeFromVnd, eta } = store.shipping;

  return (
    <PageFrame>
      <PageHeader
        title="Giới thiệu An Chi Trầm Hương"
        desc="Một góc nhỏ bán trầm hương cho những buổi tối chậm lại, góc làm việc thơm dịu và bàn thờ ấm cúng."
        crumbs={[
          { name: "Trang chủ", href: "/" },
          { name: "Giới thiệu", href: aboutHref },
        ]}
      />

      <div className="grid gap-8 lg:grid-cols-12 lg:gap-6">
        <div className="max-w-[68ch] space-y-4 text-lg leading-[1.75] lg:col-span-8">
          <p>
            Ai mới chơi trầm cũng sợ mua nhầm hàng không đúng lời quảng cáo. Nên {site.name} chọn cách bán đơn giản: nói rõ
            món hàng là gì, dùng thế nào, và chỉ nói những gì kiểm tra được.
          </p>
          <p>
            Shop có nụ trầm, nhang trầm và vòng tay trầm hương. Bạn cũng có thể tự phối một chiếc vòng của riêng mình ở mục
            Thiết kế vòng tay. Đặt hàng ngay trên website sau khi tạo tài khoản, có gì cần hỏi thì nhắn shop ở khung chat nhé.
          </p>
        </div>
        <div className="flex items-start justify-center lg:col-span-4">
          <BrandLogo variant="stacked" className="text-5xl text-brand" />
        </div>
      </div>

      <Section title="Nguyên tắc bán hàng" id="nguyen-tac">
        <ul className="grid gap-4 md:grid-cols-2">
          {principles.map((item) => (
            <li key={item.title} className="rounded-3xl border border-edge bg-surface p-5">
              <h3 className="font-serif text-xl">{item.title}</h3>
              <p className="mt-2 text-ink-2">{item.text}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Giao hàng và đổi trả" id="giao-hang">
        <ul className="max-w-[68ch] list-disc space-y-2 pl-5 leading-[1.75]">
          <li>Giao toàn quốc{eta ? ` trong ${eta}` : ""}.</li>
          {/* Phí giao 0 thường là shop chưa điền ở CMS, không ghi là miễn phí */}
          {flatFeeVnd > 0 && (
            <li>
              Phí giao {formatVnd(flatFeeVnd)}
              {freeFromVnd ? `, miễn phí cho đơn từ ${formatVnd(freeFromVnd)}` : ""}.
            </li>
          )}
          <li>Thanh toán khi nhận hàng hoặc chuyển khoản ngân hàng.</li>
          {store.returnPolicy && <li>{store.returnPolicy}</li>}
        </ul>
      </Section>

      <Section title="Liên hệ" id="lien-he">
        <address className="flex flex-col gap-1 not-italic leading-[1.75]">
          {store.address && <span>Địa chỉ: {store.address}</span>}
          {store.phone && (
            <a href={`tel:${store.phone.replace(/\s/g, "")}`} className="w-fit hover:text-wood">
              Điện thoại: {store.phone}
            </a>
          )}
          {store.email && (
            <a href={`mailto:${store.email}`} className="w-fit hover:text-wood">
              Email: {store.email}
            </a>
          )}
          {store.openingHours && <span>Giờ làm việc: {store.openingHours}</span>}
        </address>
        <div className="mt-6 flex flex-wrap gap-2">
          <Button href={productsHref}>Xem sản phẩm</Button>
          <Button href={postHref("cach-phan-biet-tram-huong-that")} variant="outline">
            Cách phân biệt trầm hương thật
          </Button>
        </div>
      </Section>
    </PageFrame>
  );
}
