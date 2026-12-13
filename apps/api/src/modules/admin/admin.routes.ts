import { Router } from "express";
import { z } from "zod";
import { env } from "../../env.js";
import { checkCredentials, issueToken, requireAdmin, type StaffContext } from "../../lib/auth.js";
import { PERMISSION_MODULES, requirePermission } from "../../lib/permissions.js";
import { hashPassword, verifyPassword } from "../../lib/password.js";
import { prisma } from "../../lib/prisma.js";
import { clientIp } from "../../lib/client-ip.js";
import { failureLimiter } from "../../lib/rate-limit.js";
import { scheduleRevalidate } from "../../lib/revalidate.js";
import { HttpError } from "../../middleware/errors.js";
import { adminBlogRouter } from "./admin.blog.js";
import { adminBraceletRouter } from "./admin.bracelet.js";
import { adminBusinessRouter } from "./admin.business.js";
import { adminExcelRouter } from "./admin.excel.js";
import { adminFinanceRouter } from "./admin.finance.js";
import { adminGiftsRouter } from "./admin.gifts.js";
import { adminCatalogRouter } from "./admin.catalog.js";
import { adminHomeRouter } from "./admin.home.js";
import { adminInboxRouter } from "./admin.inbox.js";
import { adminInventoryRouter } from "./admin.inventory.js";
import { adminMediaRouter } from "./admin.media.js";
import { adminSalesRouter } from "./admin.sales.js";
import { adminStaffRouter } from "./admin.staff.js";
import { adminStoreRouter } from "./admin.store.js";
import { adminOrdersRouter } from "./admin.orders.js";
import { adminPagesRouter } from "./admin.pages.js";
import { adminSuppliersRouter } from "./admin.suppliers.js";

export const adminRouter = Router();

// Chặn dò mật khẩu: tối đa 10 lần sai mỗi IP trong 15 phút
const limiter = failureLimiter({ max: 10, windowMs: 15 * 60 * 1000, message: "Bạn đã nhập sai nhiều lần. Vui lòng thử lại sau 15 phút." });

// Tài khoản trong .env là chủ shop: lần đầu đăng nhập thì tạo bản ghi nhân viên tương ứng
async function ensureOwner() {
  const email = env.ADMIN_EMAIL.toLowerCase();
  const existing = await prisma.staffUser.findUnique({ where: { email } });
  if (existing) return existing.active ? existing : null;
  return prisma.staffUser.create({ data: { email, name: "Chủ shop", role: "OWNER", passwordHash: await hashPassword(env.ADMIN_PASSWORD) } });
}

adminRouter.post("/login", async (req, res) => {
  const ip = clientIp(req);
  limiter.check(ip);
  const { email, password } = z.object({ email: z.string(), password: z.string() }).parse(req.body);
  const staff = await prisma.staffUser.findUnique({ where: { email: email.trim().toLowerCase() }, omit: { passwordHash: false } });
  let user: { id: string } | null = null;
  if (staff?.active && (await verifyPassword(password, staff.passwordHash))) user = staff;
  else if (checkCredentials(email, password)) user = await ensureOwner();
  if (!user) {
    limiter.fail(ip);
    throw new HttpError(401, "Tài khoản hoặc mật khẩu chưa đúng.", "BAD_CREDENTIALS");
  }
  limiter.reset(ip);
  res.json({ data: issueToken(user.id) });
});

if (env.DEV_LOGIN === "on" && env.NODE_ENV !== "production") {
  adminRouter.post("/dev-login", async (_req, res) => {
    const owner = await ensureOwner();
    if (!owner) throw new HttpError(403, "Tài khoản chủ shop đang bị khoá.");
    res.json({ data: issueToken(owner.id) });
  });
}

adminRouter.use(requireAdmin);
// Quyền theo ma trận, xét theo đoạn đầu của đường dẫn. Xem lib/permissions.ts
adminRouter.use(requirePermission);
// Lưu thành công ở CMS thì báo web bỏ cache, để bài nháp, sản phẩm ẩn biến mất ngay
adminRouter.use((req, res, next) => {
  if (req.method !== "GET" && req.method !== "HEAD") res.on("finish", () => { if (res.statusCode < 400) scheduleRevalidate(); });
  next();
});

adminRouter.get("/me", (_req, res) => {
  res.json({ data: res.locals.staff as StaffContext, meta: { modules: PERMISSION_MODULES.map(({ key, label }) => ({ key, label })) } });
});

// Excel trước mọi router mục, để /<mục>/export.xlsx không lọt vào route /<mục>/:id
adminRouter.use(adminExcelRouter);
adminRouter.use(adminInboxRouter);
adminRouter.use(adminHomeRouter);
adminRouter.use(adminCatalogRouter);
adminRouter.use(adminBraceletRouter);
adminRouter.use(adminBlogRouter);
adminRouter.use(adminPagesRouter);
adminRouter.use(adminOrdersRouter);
adminRouter.use(adminSalesRouter);
// Vốn, kho, nhân viên chỉ chủ shop xem
adminRouter.use(adminMediaRouter);
adminRouter.use(adminBusinessRouter);
adminRouter.use(adminSuppliersRouter);
adminRouter.use(adminInventoryRouter);
adminRouter.use(adminGiftsRouter);
adminRouter.use(adminFinanceRouter);
adminRouter.use(adminStaffRouter);
adminRouter.use(adminStoreRouter);
