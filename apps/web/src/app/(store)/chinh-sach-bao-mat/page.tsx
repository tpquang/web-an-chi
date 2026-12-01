import Link from "next/link";
import type { ReactNode } from "react";
import { PageFrame, PageHeader, Section } from "@/components/ui/layout";
import { getStore } from "@/lib/api";
import { accountHref, policyHref, privacyHref } from "@/lib/links";
import { staticPageMeta } from "@/lib/page-seo";
import { COLLECTED_DATA, PRIVACY_EFFECTIVE_LABEL } from "@/lib/privacy";
import { site } from "@/lib/site";

// Chính sách bảo mật dữ liệu cá nhân theo Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định 356/2025/NĐ-CP.
// Nội dung phải khớp với việc hệ thống làm thật: thêm ô nhập, dịch vụ bên ngoài, cách lưu mới thì sửa trang này
// (bảng dữ liệu ở lib/privacy.ts) và đổi PRIVACY_VERSION ở cả web và API khi thay đổi đáng kể
export function generateMetadata() {
  return staticPageMeta("privacy", privacyHref);
}

const link = "underline underline-offset-4 hover:text-wood";

export default async function PrivacyPage() {
  const store = await getStore();
  const shopName = store.name || site.name;
  const contact = (
    <>
      {store.phone && <>gọi {store.phone}, </>}
      {store.email && <>email {store.email}, </>}
      hoặc nhắn shop ở khung chat trên website
    </>
  );

  return (
    <PageFrame>
      <PageHeader
        title="Chính sách bảo mật dữ liệu cá nhân"
        desc={`Hiệu lực từ ngày ${PRIVACY_EFFECTIVE_LABEL}. Trang này nói rõ ${shopName} thu những thông tin nào, dùng để làm gì, lưu bao lâu và bạn có những quyền gì.`}
        crumbs={[
          { name: "Trang chủ", href: "/" },
          { name: "Chính sách bảo mật", href: privacyHref },
        ]}
      />

      <div className="max-w-[68ch] text-justify leading-[1.75]">
        <Section title="Ai chịu trách nhiệm dữ liệu của bạn" id="ben-kiem-soat">
          <p>
            {shopName} là bên kiểm soát và xử lý dữ liệu cá nhân bạn cung cấp trên website này, theo Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 và Nghị định
            356/2025/NĐ-CP.
          </p>
          <address className="mt-3 flex flex-col gap-1 not-italic">
            <span>{shopName}</span>
            {store.address && <span>Địa chỉ: {store.address}</span>}
            {store.phone && <span>Điện thoại: {store.phone}</span>}
            {store.email && <span>Email: {store.email}</span>}
          </address>
        </Section>

        <Section title="Shop thu những thông tin nào" id="thong-tin-thu-thap">
          <p>Shop chỉ thu thông tin cần cho từng việc dưới đây. Ô không đánh dấu bắt buộc thì bạn để trống được.</p>
          <dl className="mt-4 flex flex-col gap-5">
            {COLLECTED_DATA.map((row) => (
              <div key={row.group} className="border-l-2 border-line pl-4">
                <dt className="font-medium text-ink">{row.group}</dt>
                <dd className="mt-1 text-sm text-ink-3">{row.when}</dd>
                <dd className="mt-1">{row.data}</dd>
                <dd className="mt-1 text-ink-2">Để: {row.purpose}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4">
            Shop không thu số căn cước, ảnh giấy tờ, số thẻ ngân hàng, vị trí chính xác của bạn hay dữ liệu sức khoẻ, và không thu dữ liệu từ nguồn nào khác ngoài
            những gì bạn nhập hoặc Google cho biết khi bạn chọn đăng nhập bằng Google.
          </p>
        </Section>

        <Section title="Đồng ý và rút lại đồng ý" id="dong-y">
          <Bullets>
            <li>
              Bạn đồng ý bằng cách tự tích ô &quot;Tôi đã đọc và đồng ý với Chính sách mua hàng và Chính sách bảo mật&quot; ở lần đầu trong các bước: đăng nhập,
              tạo tài khoản, tiếp tục với Google (phải tích ô trước khi bấm nút), thêm sản phẩm vào giỏ, đặt hàng. Shop không tích sẵn thay bạn.
            </li>
            <li>
              Với tài khoản, shop lưu thời điểm đồng ý, bước bạn đồng ý (tạo tài khoản, đăng nhập, Google, đặt hàng) và phiên bản chính sách để làm bằng chứng.
              Đồng ý ở bước thêm vào giỏ khi chưa đăng nhập chỉ ghi trên trình duyệt của bạn, vì lúc đó shop chưa nhận thông tin nào của bạn.
            </li>
            <li>Shop chỉ dùng thông tin cho mục đích đã nói ở trên. Muốn dùng cho mục đích khác, shop sẽ hỏi bạn riêng.</li>
            <li>
              Shop không gửi tin quảng cáo, khuyến mãi qua điện thoại, tin nhắn, Zalo hay email khi bạn chưa đồng ý riêng cho việc đó. Đồng ý chính sách này không
              có nghĩa là đồng ý nhận quảng cáo.
            </li>
            <li>
              Bạn rút lại đồng ý bất cứ lúc nào bằng cách liên hệ shop. Việc rút lại không ảnh hưởng đến những gì shop đã làm hợp pháp trước đó. Sau khi rút, shop
              không thể nhận đơn mới qua tài khoản của bạn, vì đơn hàng cần thông tin giao hàng.
            </li>
          </Bullets>
        </Section>

        <Section title="Chia sẻ với ai" id="chia-se">
          <p>Shop không bán, cho thuê hay trao đổi dữ liệu cá nhân của bạn. Shop chỉ chia sẻ phần cần thiết cho:</p>
          <Bullets>
            <li>Đơn vị vận chuyển: tên, số điện thoại, địa chỉ người nhận và số tiền thu hộ, để giao đơn của bạn.</li>
            <li>Ngân hàng: thông tin tài khoản nhận tiền khi shop hoàn tiền cho bạn.</li>
            <li>Nhà cung cấp máy chủ: nơi đặt website và cơ sở dữ liệu. Họ chỉ lưu giữ kỹ thuật, không được dùng dữ liệu cho việc khác.</li>
            <li>
              Google: khi bạn chọn đăng nhập bằng Google, và khi website bật Google Analytics để đo lượt xem. Máy chủ của Google có thể đặt ngoài Việt Nam. Shop
              không gửi tên, số điện thoại, địa chỉ của bạn vào Google Analytics.
            </li>
            <li>Cơ quan nhà nước có thẩm quyền, khi có yêu cầu bằng văn bản theo quy định pháp luật.</li>
          </Bullets>
        </Section>

        <Section title="Lưu trong bao lâu" id="luu-tru">
          <Bullets>
            <li>Tài khoản: tới khi bạn yêu cầu xoá tài khoản.</li>
            <li>
              Đơn hàng: trong thời hạn pháp luật về kế toán, thuế yêu cầu lưu chứng từ bán hàng. Hết thời hạn, shop xoá hoặc bỏ phần nhận diện được bạn (tên, số
              điện thoại, địa chỉ).
            </li>
            <li>Trò chuyện với shop: tới khi không còn cần để hỗ trợ bạn, hoặc khi bạn yêu cầu xoá.</li>
            <li>Thông tin tài khoản nhận hoàn tiền: chỉ dùng cho lần hoàn tiền đó, shop xoá khỏi tin nhắn sau khi chuyển xong.</li>
            <li>Giỏ hàng, bản nháp đặt hàng lưu trên trình duyệt của bạn; bạn xoá được bằng cách xoá dữ liệu trang web trong cài đặt trình duyệt.</li>
          </Bullets>
        </Section>

        <Section title="Shop bảo vệ dữ liệu thế nào" id="bao-ve">
          <Bullets>
            <li>Website dùng kết nối mã hoá HTTPS. Mật khẩu lưu dạng mã hoá một chiều, không ai đọc ngược được.</li>
            <li>Phiên đăng nhập giữ trong cookie mà mã trên trang không đọc được. Đổi mật khẩu thì các thiết bị khác tự đăng xuất.</li>
            <li>Nhân viên dùng tài khoản riêng, chỉ xem được phần việc được giao. Khoá tài khoản nhân viên thì có hiệu lực ngay.</li>
            <li>
              Khi xảy ra sự cố lộ, mất dữ liệu, shop lập biên bản, báo cơ quan chuyên trách bảo vệ dữ liệu cá nhân (Bộ Công an) trong 72 giờ theo quy định và
              báo cho bạn nếu sự cố có thể ảnh hưởng tới bạn.
            </li>
          </Bullets>
        </Section>

        <Section title="Quyền của bạn" id="quyen">
          <p>Theo Luật Bảo vệ dữ liệu cá nhân, bạn có quyền:</p>
          <Bullets>
            <li>Được biết shop xử lý dữ liệu nào của bạn, để làm gì.</li>
            <li>Đồng ý, không đồng ý hoặc rút lại đồng ý.</li>
            <li>
              Xem và sửa thông tin của mình. Họ tên, email, địa chỉ, mật khẩu bạn tự sửa ở{" "}
              <Link href={accountHref} className={link}>
                trang tài khoản
              </Link>
              .
            </li>
            <li>Yêu cầu shop cung cấp bản sao dữ liệu của bạn, xoá dữ liệu, hạn chế hoặc phản đối việc xử lý.</li>
            <li>Khiếu nại, tố cáo, khởi kiện và yêu cầu bồi thường khi quyền của bạn bị vi phạm.</li>
          </Bullets>
          <p className="mt-3">
            Để thực hiện các quyền này, bạn {contact}, ghi rõ yêu cầu và số điện thoại hoặc email của tài khoản. Shop có thể hỏi lại vài thông tin, như mã một đơn
            đã đặt, để chắc chắn bạn là chủ tài khoản. Shop xác nhận đã nhận yêu cầu trong 2 ngày làm việc và thực hiện xong trong thời hạn pháp luật quy định.
          </p>
          <p className="mt-3">
            Một số thông tin shop không xoá ngay được dù bạn yêu cầu, như đơn hàng còn trong thời hạn lưu chứng từ kế toán, thuế, hoặc đơn đang có tranh chấp.
            Khi đó shop nói rõ lý do và chỉ giữ phần pháp luật bắt buộc.
          </p>
        </Section>

        <Section title="Trẻ em" id="tre-em">
          <p>
            Website không dành cho người dưới 16 tuổi tự tạo tài khoản hay đặt hàng. Cha mẹ hoặc người giám hộ đặt hàng thay. Nếu biết shop đang giữ thông tin của
            một trẻ em mà chưa có đồng ý của cha mẹ, bạn báo shop để shop xoá.
          </p>
        </Section>

        <Section title="Thay đổi chính sách" id="thay-doi">
          <p>
            Khi sửa chính sách này, shop đăng bản mới tại đây kèm ngày hiệu lực. Thay đổi về loại dữ liệu thu hoặc mục đích sử dụng thì shop hỏi lại sự đồng ý
            của bạn ở lần đăng nhập hoặc đặt hàng tiếp theo.
          </p>
        </Section>

        <Section title="Liên hệ và khiếu nại" id="lien-he">
          <p>
            Câu hỏi về dữ liệu cá nhân, bạn {contact}. Nếu chưa hài lòng với cách shop giải quyết, bạn có quyền gửi phản ánh tới Cục An ninh mạng và phòng, chống
            tội phạm sử dụng công nghệ cao (A05), Bộ Công an, cơ quan chuyên trách bảo vệ dữ liệu cá nhân.
          </p>
          <p className="mt-3">
            Xem thêm{" "}
            <Link href={policyHref} className={link}>
              Chính sách mua hàng
            </Link>
            .
          </p>
        </Section>
      </div>
    </PageFrame>
  );
}

function Bullets({ children }: { children: ReactNode }) {
  return <ul className="mt-3 list-disc space-y-2 pl-5">{children}</ul>;
}
