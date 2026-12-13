import { createManualOrder, customerInput, manualOrderInput } from "../../../modules/admin/admin.sales.js";
import { prisma } from "../../prisma.js";
import { CellError, defineTemplate, excelDate, excelDateTime } from "../columns.js";
import { orderStatusLabel, paymentMethodLabel, paymentStatusLabel, salesChannelLabel } from "../labels.js";

// Excel hay lưu số điện thoại thành số và mất số 0 đầu
const phoneText = (value: unknown) => {
  if (value === undefined || value === null) return "";
  const text = String(value).trim();
  return /^[1-9]\d{8}$/.test(text) ? `0${text}` : text;
};

// ---- Khách hàng
const loadCustomers = () => prisma.customer.findMany({ omit: { passwordHash: false }, include: { _count: { select: { orders: true } } }, orderBy: [{ createdAt: "asc" }, { id: "asc" }] });
type CustomerRow = Awaited<ReturnType<typeof loadCustomers>>[number];

export const customersTemplate = defineTemplate({
  path: "customers",
  fileName: "khach-hang",
  title: "khách hàng",
  columns: [
    { key: "name", header: "Tên khách", type: "text", required: true, width: 26, value: (c: CustomerRow) => c.name },
    { key: "phone", header: "Số điện thoại", type: "text", required: true, note: "10 chữ số, bắt đầu bằng 0.", value: (c) => c.phone },
    { key: "email", header: "Email", type: "text", width: 26, value: (c) => c.email },
    { key: "address", header: "Địa chỉ", type: "text", width: 40, value: (c) => c.address },
    { key: "hasAccount", header: "Có tài khoản", type: "bool", exportOnly: true, value: (c) => Boolean(c.passwordHash || c.googleSub) },
    { key: "orders", header: "Số đơn", type: "int", exportOnly: true, value: (c) => c._count.orders },
    { key: "createdAt", header: "Ngày tạo", type: "datetime", exportOnly: true, value: (c) => excelDateTime(c.createdAt) },
  ],
  load: loadCustomers,
  import: {
    guide: "mỗi dòng tạo một hồ sơ khách, chưa có mật khẩu đăng nhập. Khoá trùng là số điện thoại.",
    keyColumn: "phone",
    toInput: ([v]) => {
      const phone = phoneText(v.phone);
      if (!phone) throw new CellError("phone", "Ô này bắt buộc.");
      return { ...v, phone, email: v.email ?? "" };
    },
    schema: customerInput,
    key: (input) => input.phone ?? "",
    existing: async (phones) => new Set((await prisma.customer.findMany({ where: { phone: { in: phones } }, select: { phone: true } })).map((c) => c.phone!)),
    duplicateMessage: "Đã có khách dùng số điện thoại này.",
    create: (tx, input) => tx.customer.create({ data: { name: input.name, phone: input.phone, email: input.email, address: input.address } }),
  },
});

// ---- Đơn hàng: mỗi dòng một món, gom theo mã đơn. Nhập đi qua luồng nhập đơn tay (trừ kho, ghi giá vốn)
const loadOrderLines = async () => {
  const orders = await prisma.order.findMany({ include: { items: { include: { product: { select: { slug: true } } } } }, orderBy: [{ createdAt: "asc" }, { id: "asc" }] });
  return orders.flatMap((order) => order.items.map((item) => ({ order, item })));
};
type OrderLineRow = Awaited<ReturnType<typeof loadOrderLines>>[number];

export const ordersTemplate = defineTemplate({
  path: "orders",
  fileName: "don-hang",
  title: "đơn hàng",
  columns: [
    { key: "code", header: "Mã đơn", type: "text", required: true, width: 18, note: "Khi nhập: mã tự đặt để gom các món cùng đơn; đơn mới được cấp mã khác. Trùng mã đơn đã có thì báo lỗi.", value: (r: OrderLineRow) => r.order.code },
    { key: "createdAt", header: "Ngày đặt", type: "date", value: (r) => excelDate(r.order.createdAt) },
    { key: "channel", header: "Kênh", type: "enum", options: salesChannelLabel, note: "Bỏ trống là Giới thiệu.", value: (r) => r.order.channel },
    { key: "externalCode", header: "Mã sàn", type: "text", value: (r) => r.order.externalCode },
    { key: "customerName", header: "Tên khách", type: "text", required: true, width: 22, value: (r) => r.order.customerName },
    { key: "customerPhone", header: "Số điện thoại", type: "text", value: (r) => r.order.customerPhone || null },
    { key: "address", header: "Địa chỉ", type: "text", width: 36, value: (r) => r.order.address || null },
    { key: "product", header: "Sản phẩm (slug)", type: "text", required: true, width: 28, value: (r) => r.item.product?.slug ?? r.item.productName },
    { key: "productName", header: "Tên sản phẩm", type: "text", exportOnly: true, width: 28, value: (r) => r.item.productName },
    { key: "quantity", header: "Số lượng", type: "int", required: true, value: (r) => r.item.quantity },
    { key: "unitPriceVnd", header: "Đơn giá", type: "int", required: true, value: (r) => r.item.unitPriceVnd },
    { key: "shippingVnd", header: "Ship thu khách", type: "int", note: "Ghi ở dòng đầu của đơn.", value: (r) => r.order.shippingVnd },
    { key: "shippingCostVnd", header: "Ship thực trả", type: "int", value: (r) => r.order.shippingCostVnd },
    { key: "platformFeeVnd", header: "Phí sàn", type: "int", value: (r) => r.order.platformFeeVnd },
    { key: "paymentMethod", header: "Cách thanh toán", type: "enum", options: paymentMethodLabel, value: (r) => r.order.paymentMethod },
    { key: "paymentStatus", header: "Thanh toán", type: "enum", options: paymentStatusLabel, value: (r) => r.order.paymentStatus },
    { key: "status", header: "Trạng thái", type: "enum", options: orderStatusLabel, note: "Nhập chỉ nhận Đã xác nhận, Đang giao, Đã giao.", value: (r) => r.order.status },
    { key: "note", header: "Ghi chú", type: "text", width: 30, value: (r) => r.order.note },
    { key: "totalVnd", header: "Tổng đơn", type: "int", exportOnly: true, value: (r) => r.order.totalVnd },
    { key: "paidVnd", header: "Đã thu", type: "int", exportOnly: true, value: (r) => r.order.paidVnd },
  ],
  load: loadOrderLines,
  import: {
    guide: "các dòng cùng Mã đơn thành một đơn, mỗi dòng một món. Đơn tạo như Nhập đơn tay: trừ kho, ghi giá vốn lúc bán. Phí ship, thanh toán, trạng thái lấy ở dòng đầu.",
    groupBy: "code",
    keyColumn: "code",
    prepare: async () => new Map((await prisma.product.findMany({ select: { id: true, slug: true } })).map((p) => [p.slug, p.id])),
    toInput: (rows, products: Map<string, string>) => {
      const [first] = rows;
      if (first.status && !["CONFIRMED", "SHIPPING", "COMPLETED"].includes(String(first.status))) throw new CellError("status", "Đơn nhập từ Excel chỉ nhận Đã xác nhận, Đang giao hoặc Đã giao.");
      return {
        code: first.code,
        channel: first.channel,
        externalCode: first.externalCode,
        createdAt: first.createdAt,
        customer: { name: first.customerName, phone: phoneText(first.customerPhone), address: first.address },
        items: rows.map((r, i) => {
          const productId = products.get(String(r.product));
          if (!productId) throw new CellError("product", `Không có sản phẩm slug "${r.product}".`, i);
          return { productId, quantity: r.quantity, unitPriceVnd: r.unitPriceVnd };
        }),
        shippingVnd: first.shippingVnd,
        shippingCostVnd: first.shippingCostVnd,
        platformFeeVnd: first.platformFeeVnd,
        paymentMethod: first.paymentMethod,
        paymentStatus: first.paymentStatus,
        status: first.status,
        note: first.note,
      };
    },
    // Giữ mã đơn trong file để kiểm trùng, schema nhập đơn tay bỏ qua trường lạ
    schema: {
      safeParse: (value: unknown) => {
        const result = manualOrderInput.safeParse(value);
        return result.success ? { success: true as const, data: { ...result.data, code: String((value as { code: unknown }).code) } } : result;
      },
    },
    key: (input) => input.code,
    existing: async (codes) => new Set((await prisma.order.findMany({ where: { code: { in: codes } }, select: { code: true } })).map((o) => o.code)),
    duplicateMessage: "Mã đơn này đã có. Đơn đã nhập rồi thì bỏ dòng này, đơn mới thì đặt mã khác.",
    create: (tx, input, ctx) => {
      const { code: _code, ...order } = input;
      return createManualOrder(tx, order, ctx.staff);
    },
  },
});
