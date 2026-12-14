import Link from "next/link";
import type { ReactNode } from "react";
import { PageFrame, PageHeader, Section } from "@/components/ui/layout";
import { getStore } from "@/lib/api";
import { aboutHref, accountHref, orderLookupHref, policyHref, privacyHref } from "@/lib/links";
import { staticPageMeta } from "@/lib/page-seo";
import { PRIVACY_EFFECTIVE_LABEL } from "@/lib/privacy";
import { formatVnd, site } from "@/lib/site";
import { CUSTOM_LEAD_TIME, customDepositPercent, getWarrantyHref } from "@/lib/terms";

// Chính sách mua hàng: điều khoản khách đồng ý khi đăng nhập, tạo tài khoản hoặc lần đầu thêm vào giỏ (lib/consent.ts).
// Tiêu đề, mô tả sửa ở CMS > Cài đặt SEO. Phí giao, thời gian giao, đổi trả, cọc lấy từ CMS > Thông tin cửa hàng
// để trang này, trang giới thiệu và Product schema luôn nói cùng một con số. Nội dung phải khớp việc hệ thống làm thật:
// đổi luồng đặt hàng, thanh toán, huỷ thì sửa trang này và đổi PRIVACY_VERSION (web và API) khi thay đổi đáng kể
export function generateMetadata() {
  return staticPageMeta("policy", policyHref);
}

const link = "underline underline-offset-4 hover:text-wood";

export default async function PolicyPage() {
  const [store, warrantyHref] = await Promise.all([getStore(), getWarrantyHref()]);
  const shopName = store.name || site.name;
  const { flatFeeVnd, freeFromVnd, eta } = store.shipping;
  const holdHours = store.paymentHoldHours ?? 24;
  const customDeposit = customDepositPercent(store);
  // Cọc chỉ áp dụng khi shop có tài khoản nhận chuyển khoản
  const deposit = store.deposit?.enabled && store.bank ? store.deposit : null;
  const depositWhen = deposit
    ? [
        deposit.forCustom && "có vòng tự thiết kế",
        deposit.forPreorder && "là đơn chờ chuẩn bị hoặc đặt trước ngày mở bán",
        deposit.forMarked && "có sản phẩm làm theo đơn (ghi rõ ở trang sản phẩm)",
        deposit.minOrderVnd !== null && (deposit.minOrderVnd > 0 ? `có tiền hàng từ ${formatVnd(deposit.minOrderVnd)}` : "trả tiền khi nhận hàng"),
      ].filter(Boolean)
    : [];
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
        title="Chính sách mua hàng"
        desc={`Hiệu lực từ ngày ${PRIVACY_EFFECTIVE_LABEL}. Những điều bạn và ${shopName} cùng thống nhất khi mua hàng trên website: đặt hàng, thanh toán, giao hàng, đổi trả, bảo hành và cách shop dùng thông tin của bạn.`}
        crumbs={[
          { name: "Trang chủ", href: "/" },
          { name: "Chính sách mua hàng", href: policyHref },
        ]}
      />

      <div className="max-w-[68ch] text-justify leading-[1.75]">
        <Section title="Áp dụng khi nào" id="ap-dung">
          <Bullets>
            <li>
              Chính sách này áp dụng cho mọi đơn đặt trên website của {shopName}. Bạn đồng ý bằng cách tự tích ô đồng ý khi đăng nhập, tạo tài khoản (kể cả
              đăng nhập bằng Google) hoặc lần đầu thêm sản phẩm vào giỏ. Shop không tích sẵn thay bạn.
            </li>
            <li>
              Cách shop thu thập, dùng và bảo vệ thông tin cá nhân của bạn nằm ở{" "}
              <Link href={privacyHref} className={link}>
                Chính sách bảo mật
              </Link>
              , là một phần của chính sách này.
            </li>
            <li>Người dưới 16 tuổi nhờ cha mẹ hoặc người giám hộ đặt hàng thay.</li>
            <li>
              Khi shop sửa chính sách, bản mới đăng tại đây kèm ngày hiệu lực và shop hỏi lại sự đồng ý của bạn ở lần đăng nhập hoặc đặt hàng tiếp theo. Đơn đã
              đặt vẫn theo chính sách lúc bạn đặt.
            </li>
          </Bullets>
        </Section>

        <Section title="Tài khoản" id="tai-khoan">
          <Bullets>
            <li>
              Bạn cần tài khoản để đặt hàng, tạo bằng số điện thoại và mật khẩu hoặc bằng Google. Số điện thoại dùng để shop gọi xác nhận đơn và giao hàng.
            </li>
            <li>Bạn giữ kín mật khẩu của mình. Thấy tài khoản có dấu hiệu bị người khác dùng thì báo shop ngay để shop khoá và đặt lại mật khẩu.</li>
            <li>
              Thông tin trong tài khoản bạn tự xem, sửa ở{" "}
              <Link href={accountHref} className={link}>
                trang tài khoản
              </Link>
              . Muốn xoá tài khoản, bạn nhắn shop.
            </li>
          </Bullets>
        </Section>

        <Section title="Đặt hàng và xác nhận" id="dat-hang">
          <ol className="mt-3 list-decimal space-y-2 pl-5">
            <li>Chọn sản phẩm, thêm vào giỏ. Giỏ hàng lưu ngay trên trình duyệt của bạn.</li>
            <li>Bấm Thanh toán, đăng nhập hoặc tạo tài khoản, rồi điền tên, số điện thoại, địa chỉ người nhận.</li>
            <li>Chọn cách thanh toán, xem lại tổng tiền gồm tiền hàng, phí giao và tiền cọc nếu có, rồi bấm Đặt hàng.</li>
            <li>Shop gọi số điện thoại bạn để lại để xác nhận. Đơn chỉ được làm và gửi đi sau khi shop xác nhận với bạn.</li>
          </ol>
          <Bullets>
            <li>Bạn kiểm tra kỹ thông tin trước khi bấm Đặt hàng. Cần sửa địa chỉ, số lượng sau khi đặt thì nhắn shop trước khi shop gửi hàng.</li>
            <li>
              Shop có thể từ chối hoặc huỷ đơn khi không liên lạc được với bạn sau nhiều lần gọi, khi giá hiển thị bị sai rõ ràng do lỗi hệ thống, hoặc khi đơn
              có dấu hiệu đặt ảo. Shop báo lý do cho bạn và hoàn đủ tiền đã chuyển.
            </li>
            <li>
              Theo dõi trạng thái đơn ở trang tài khoản hoặc trang{" "}
              <Link href={orderLookupHref} className={link}>
                tra cứu đơn hàng
              </Link>
              .
            </li>
          </Bullets>
        </Section>

        <Section title="Giá và hàng chờ chuẩn bị" id="gia">
          <Bullets>
            <li>Giá ghi bằng đồng Việt Nam, chưa gồm phí giao. Tổng tiền phải trả hiện đủ ở bước đặt hàng trước khi bạn bấm Đặt hàng.</li>
            <li>Giá có thể đổi theo thời điểm. Đơn đã đặt giữ đúng giá lúc bạn đặt.</li>
            <li>
              Món đang hết hoặc không đủ số lượng bạn vẫn đặt được. Khi đó đơn ở trạng thái Chờ chuẩn bị: shop gọi báo ngày có hàng, đóng gói xong mới giao.
              Bạn không đồng ý thời gian chờ thì huỷ đơn miễn phí, tiền đã chuyển được hoàn đủ.
            </li>
          </Bullets>
        </Section>

        <Section title="Thanh toán" id="thanh-toan">
          <Bullets>
            <li>Thanh toán khi nhận hàng (COD), được xem hàng trước khi trả.</li>
            {store.bank && (
              <li>
                Chuyển khoản ngân hàng: số tài khoản và nội dung chuyển khoản hiện ở trang đơn hàng sau khi đặt. Bạn chuyển trong {holdHours} giờ; quá hạn
                chưa nhận được tiền, đơn tự huỷ để nhường hàng cho khách khác.
              </li>
            )}
            {deposit && depositWhen.length > 0 && (
              <li>
                Đặt cọc {deposit.percent}% tiền hàng khi đơn {depositWhen.join(", ")} và bạn chọn trả khi nhận hàng. Tiền cọc chuyển khoản trong {holdHours} giờ,
                phần còn lại trả khi nhận.
              </li>
            )}
            <li>Shop không bao giờ hỏi mã OTP, mật khẩu ngân hàng hay số thẻ của bạn, kể cả qua điện thoại hay tin nhắn.</li>
          </Bullets>
        </Section>

        <Section title="Giao hàng" id="giao-hang">
          <Bullets>
            <li>Giao toàn quốc qua đơn vị vận chuyển.{eta ? ` Thời gian nhận hàng ${eta}.` : ""}</li>
            <li>
              {flatFeeVnd > 0
                ? `Phí giao ${formatVnd(flatFeeVnd)} mỗi đơn${freeFromVnd ? `, miễn phí cho đơn từ ${formatVnd(freeFromVnd)}` : ""}. `
                : ""}
              Phí giao hiện rõ ở bước đặt hàng trước khi bạn đặt.
            </li>
            <li>
              <strong className="font-semibold">Hàng có sẵn</strong> (nụ trầm, nhang có tăm 38cm, dụng cụ xông trầm): đóng gói kín đáo, chống ẩm và chống gãy
              vỡ, bàn giao đơn vị vận chuyển nhanh chóng sau khi shop xác nhận đơn.
            </li>
            <li>
              <strong className="font-semibold">Hàng đặt theo yêu cầu</strong> (vòng trầm tốc tự thiết kế, mix charm): shop nhận đặt và hoàn thiện trong{" "}
              {CUSTOM_LEAD_TIME} tuỳ mẫu và độ chi tiết phối hạt, charm.
              {customDeposit
                ? ` Với đơn thiết kế riêng, shop nhận cọc trước ${customDeposit}% giá trị đơn hàng để tuyển hạt và chế tác chỉn chu; phần còn lại thanh toán khi nhận hàng.`
                : ""}
            </li>
            <li>
              <strong className="font-semibold">Sản phẩm sắp ra mắt</strong> (ghi “Sắp ra mắt” ở trang sản phẩm, như nhang không tăm): chưa mở bán, shop chưa
              nhận đặt. Shop sẽ thông báo ngay khi mẻ hàng hoàn thiện.
            </li>
            <li>
              Khi nhận, bạn kiểm tra hộp còn nguyên và đúng sản phẩm. Bạn quay video lúc mở gói hàng; hộp móp, rách, thiếu hàng hay sản phẩm hư hỏng thì báo shop
              ngay để shop xử lý nhanh.
            </li>
          </Bullets>
        </Section>

        <Section title="Đổi trả" id="doi-tra">
          {/* Thời hạn đổi trả lấy từ CMS > Thông tin cửa hàng, cùng câu Product schema đọc số ngày */}
          {store.returnPolicy && <p>{store.returnPolicy}</p>}
          <p className="mt-3 font-semibold">Shop đổi hoặc trả miễn phí khi:</p>
          <Bullets>
            <li>Sản phẩm giao sai mẫu, sai kích thước (như chiều dài nhang 38cm, size nụ 38mm × 14mm hoặc số hạt, charm vòng đã chốt).</li>
            <li>Sản phẩm gãy vỡ, móp méo do vận chuyển, hoặc có dấu hiệu ẩm mốc ngay khi mở hộp.</li>
          </Bullets>
          <p className="mt-3">Bạn vui lòng quay video lúc mở gói hàng để shop xử lý nhanh chóng.</p>
          <p className="mt-3 font-semibold">Không áp dụng đổi trả:</p>
          <Bullets>
            <li>Nụ trầm, nhang trầm đã qua sử dụng, đã đốt (trừ lỗi chất lượng do nhà sản xuất).</li>
            <li>Vòng trầm tốc hoặc dụng cụ bị biến dạng, phai màu, xước bề mặt do tiếp xúc nước, hoá chất, nhiệt độ cao hoặc bảo quản sai hướng dẫn.</li>
            <li>Vòng tay thiết kế riêng, mix charm theo số đo và phối mẫu cá nhân đã xác nhận (trừ khi có lỗi từ phía shop).</li>
          </Bullets>
          <p className="mt-3">Để đổi trả, bạn gọi hoặc nhắn shop kèm mã đơn hàng và video, ảnh sản phẩm.</p>
        </Section>

        <Section title="Bảo hành" id="bao-hanh">
          <p>
            Dụng cụ xông trầm được đổi mới khi nứt vỡ do đóng gói, vận chuyển. Vòng trầm tốc được hỗ trợ thay dây, xâu lại và tư vấn làm sạch, sấy mát, vò hạt
            khi vòng bị dính ẩm.
            {warrantyHref ? (
              <>
                {" "}
                Phạm vi, chi phí và cách gửi yêu cầu ở{" "}
                <Link href={warrantyHref} className={link}>
                  Chính sách bảo hành
                </Link>
                .
              </>
            ) : (
              " Cần bảo hành, bạn gọi hoặc nhắn shop kèm mã đơn hàng và ảnh sản phẩm."
            )}
          </p>
        </Section>

        <Section title="Huỷ đơn" id="huy-don">
          <Bullets>
            <li>
              Trước khi shop xác nhận đơn: bạn tự huỷ ở trang đơn hàng hoặc{" "}
              <Link href={orderLookupHref} className={link}>
                tra cứu đơn hàng
              </Link>
              . Tiền đã chuyển được hoàn đủ.
            </li>
            <li>
              Sau khi shop xác nhận, trước khi giao: bạn gọi hoặc nhắn shop. Hàng có sẵn được hoàn đủ tiền đã chuyển.
              {deposit ? " Hàng làm riêng cho bạn (vòng tự thiết kế, sản phẩm làm theo đơn) đã bắt đầu làm nên shop giữ tiền cọc, hoàn phần còn lại." : ""}
            </li>
            <li>Đơn đang giao không huỷ được. Nếu bạn từ chối nhận hàng, shop hoàn tiền đã chuyển sau khi trừ phí giao.</li>
            <li>Shop hoàn tiền bằng chuyển khoản, thường trong 1–3 ngày làm việc kể từ khi huỷ.</li>
          </Bullets>
        </Section>

        <Section title="Thông tin shop thu thập khi bạn mua hàng" id="bao-mat">
          {/* Bản tóm tắt; nội dung đầy đủ theo Luật Bảo vệ dữ liệu cá nhân ở /chinh-sach-bao-mat */}
          <Bullets>
            <li>Tài khoản: họ tên, số điện thoại, mật khẩu (mã hoá một chiều); hoặc họ tên, email Google nếu bạn đăng nhập bằng Google.</li>
            <li>Đơn hàng: tên, số điện thoại, địa chỉ người nhận; email và ghi chú nếu bạn nhập; sản phẩm, số tiền, cách thanh toán.</li>
            <li>Shop chỉ dùng để xác nhận, giao đơn, thu tiền, hoàn tiền, đổi trả và ghi sổ theo quy định. Không bán, không cho thuê dữ liệu của bạn.</li>
            <li>Shop chỉ đưa cho đơn vị vận chuyển phần cần để giao hàng: tên, số điện thoại, địa chỉ người nhận và số tiền thu hộ.</li>
            <li>Shop không gửi quảng cáo khi bạn chưa đồng ý riêng. Đồng ý chính sách này không có nghĩa là đồng ý nhận quảng cáo.</li>
            <li>Bạn có quyền xem, sửa, yêu cầu xoá dữ liệu và rút lại đồng ý bất cứ lúc nào bằng cách liên hệ shop.</li>
          </Bullets>
          <p className="mt-3">
            Chi tiết từng loại thông tin, thời gian lưu và quyền của bạn ở{" "}
            <Link href={privacyHref} className={link}>
              Chính sách bảo mật
            </Link>
            .
          </p>
        </Section>

        <Section title="Góp ý và khiếu nại" id="khieu-nai">
          <Bullets>
            <li>Có điều gì chưa ổn với đơn hàng, bạn {contact}, kèm mã đơn. Shop phản hồi trong 2 ngày làm việc.</li>
            <li>
              Shop và bạn cùng trao đổi để giải quyết trước. Chưa thống nhất được, bạn có quyền nhờ cơ quan quản lý nhà nước về bảo vệ quyền lợi người tiêu
              dùng, hoà giải hoặc khởi kiện theo Luật Bảo vệ quyền lợi người tiêu dùng số 19/2023/QH15.
            </li>
          </Bullets>
        </Section>

        <Section title="Liên hệ" id="lien-he">
          <address className="flex flex-col gap-1 not-italic">
            <span>{shopName}</span>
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
          </address>
          <p className="mt-3">
            Xem thêm{" "}
            <Link href={aboutHref} className={link}>
              giới thiệu về {site.name}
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
