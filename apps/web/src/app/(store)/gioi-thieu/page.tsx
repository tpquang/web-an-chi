import Link from "next/link";
import type { ReactNode } from "react";
import { BrandLogo } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { PageFrame, PageHeader, Section } from "@/components/ui/layout";
import { getStore } from "@/lib/api";
import { aboutHref, braceletHref, categoryHref, policyHref, postHref, productsHref } from "@/lib/links";
import { staticPageMeta } from "@/lib/page-seo";
import { formatVnd, site } from "@/lib/site";
import { CUSTOM_LEAD_TIME, customDepositPercent, getWarrantyHref } from "@/lib/terms";

// Tiêu đề, mô tả sửa ở CMS > Cài đặt SEO
export function generateMetadata() {
  return staticPageMeta("about", aboutHref);
}

// Nội dung chủ shop duyệt 12/2026. Quy cách, trạng thái sản phẩm ở đây phải khớp sản phẩm trên CMS:
// đổi kích thước nụ, chiều dài nhang, nhang không tăm mở bán thì sửa trang này
const link = "underline underline-offset-4 hover:text-wood";
const prose = "max-w-[68ch] space-y-4 leading-[1.75]";

export default async function AboutPage() {
  const [store, warrantyHref] = await Promise.all([getStore(), getWarrantyHref()]);
  const { flatFeeVnd, freeFromVnd, eta } = store.shipping;
  const depositPercent = customDepositPercent(store);

  return (
    <PageFrame>
      <PageHeader
        title={`Về chúng tôi – ${site.name}`}
        crumbs={[
          { name: "Trang chủ", href: "/" },
          { name: "Giới thiệu", href: aboutHref },
        ]}
      />

      <div className="grid gap-8 lg:grid-cols-12 lg:gap-6">
        <div className="max-w-[68ch] text-lg leading-[1.75] lg:col-span-8">
          <p>
            <strong className="font-semibold">{site.name}</strong> ra đời từ mong muốn giữ lại hương trầm mộc mạc, chân thật từ vùng đất Phúc Trạch (Hà Tĩnh)
            và đưa vào nhịp sống hằng ngày bằng những sản phẩm sạch, tinh tế và vừa tầm. Không cầu kỳ phô trương, An Chi chọn đi chậm để từng nén nhang, viên
            nụ hay hạt vòng đều giữ được sự bình yên tự nhiên.
          </p>
        </div>
        <div className="flex items-start justify-center lg:col-span-4">
          <BrandLogo variant="stacked" className="text-5xl text-brand" />
        </div>
      </div>

      <Section title="Nguồn gốc trầm sạch Phúc Trạch" id="nguon-goc">
        <div className={prose}>
          <p>
            Vùng Phúc Trạch (Hương Khê, Hà Tĩnh) từ lâu gắn liền với nghề trồng và giữ trầm của người dân địa phương. Khí hậu, thổ nhưỡng và cách chăm cây dó
            bầu qua nhiều năm giúp gỗ trầm tích tụ hương thơm mộc mạc, ấm nhẹ và hậu ngọt thanh khiết.
          </p>
          <Bullets>
            <Item label="Nguyên liệu thuần mộc">
              Kết hợp bột trầm hương sạch Phúc Trạch cùng keo cây bời lời tự nhiên, tuyệt đối không tẩm hương liệu hoá học, không phẩm màu và không dùng hoá
              chất cuốn tàn.
            </Item>
            <Item label="Trân trọng chất liệu nguyên bản">
              Với vòng trầm tốc (làm từ gỗ dó bầu đã tích nhựa trầm, nhẹ và nổi trên nước), hạt vòng giữ nguyên nét gỗ mộc không phủ sơn bóng nhân tạo, để bề
              mặt gỗ lên sắc ấm dần theo hơi ấm cổ tay và thói quen đeo của từng người.
            </Item>
          </Bullets>
        </div>
      </Section>

      <Section title="Tinh thần “vừa tầm” trong từng sản phẩm" id="vua-tam">
        <div className={prose}>
          <p>
            Với {site.name}, “vừa tầm” không phải là làm qua loa, mà là làm đúng bản chất và đúng nhu cầu thật để ai cũng có thể an tâm dùng mỗi ngày.
          </p>
          <Bullets>
            <Item label="Giá thành chân thật">
              Làm trực tiếp từ nguồn nguyên liệu quê nhà, lược bỏ những lớp phô trương không cần thiết để mức giá luôn nhẹ nhàng, dễ tiếp cận với nhiều gia đình.
            </Item>
            <Item label="Vừa vặn không gian và thói quen">
              Từ{" "}
              <Link href={categoryHref("nu-tram-huong")} className={link}>
                Nụ Trầm
              </Link>{" "}
              size 38mm × 14mm cháy 10–15 phút (gồm Mộc Hằng Ngày và An Chi – Bản Đặc Trưng, kèm vụn trầm signature để tự do đốt riêng hoặc tận dụng linh hoạt)
              đến{" "}
              <Link href={categoryHref("nhang-tram-huong")} className={link}>
                Nhang Có Tăm 38cm
              </Link>{" "}
              (sẵn hàng, chỉ làm Bản Đặc Trưng) và Nhang Không Tăm (sắp ra mắt), mọi thiết kế đều hướng tới sự gọn gàng, dễ dùng trong căn hộ, phòng nhỏ hay góc
              làm việc.
            </Item>
            <Item label="Đồng hành nhẹ nhàng">
              Từ{" "}
              <Link href={braceletHref} className={link}>
                Vòng Trầm Tốc
              </Link>{" "}
              (hạt 6mm, 8mm, 10mm, mix charm tuỳ ý, hoàn thiện {CUSTOM_LEAD_TIME}
              {depositPercent ? `, cọc ${depositPercent}%` : ""}) đến{" "}
              <Link href={categoryHref("lu-xong-va-phu-kien")} className={link}>
                Lư hương và dụng cụ xông trầm
              </Link>
              , An Chi luôn chia sẻ rõ cách dùng, cách mở hé cửa khi đốt trầm, cách kiêng nước với vòng gỗ mộc và chính sách đổi trả minh bạch.
            </Item>
          </Bullets>
        </div>
      </Section>

      <Section title="Lời hẹn an lành cùng bạn" id="loi-hen">
        <p className="max-w-[68ch] text-lg leading-[1.75]">
          Mỗi lần châm một nén nhang, đốt một viên nụ hay đeo chiếc vòng trầm tốc trên tay, An Chi mong bạn tìm thấy một khoảng dừng dịu êm cho riêng mình:
          giản dị, sạch lành và đủ đầy sự an tâm.
        </p>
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
          <li>
            Vòng tự thiết kế, mix charm hoàn thiện trong {CUSTOM_LEAD_TIME}
            {depositPercent ? `, cọc trước ${depositPercent}% giá trị đơn` : ""}.
          </li>
          <li>Thanh toán khi nhận hàng hoặc chuyển khoản ngân hàng.</li>
          {store.returnPolicy && <li>{store.returnPolicy}</li>}
        </ul>
        <p className="mt-3 leading-[1.75]">
          Chi tiết ở{" "}
          <Link href={policyHref} className={link}>
            Chính sách mua hàng
          </Link>
          {warrantyHref && (
            <>
              {" "}
              và{" "}
              <Link href={warrantyHref} className={link}>
                Chính sách bảo hành
              </Link>
            </>
          )}
          .
        </p>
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

function Bullets({ children }: { children: ReactNode }) {
  return <ul className="list-disc space-y-3 pl-5">{children}</ul>;
}

// Gạch đầu dòng có nhãn đậm ở đầu, như bản chủ shop soạn
function Item({ label, children }: { label: string; children: ReactNode }) {
  return (
    <li>
      <strong className="font-semibold">{label}:</strong> {children}
    </li>
  );
}
