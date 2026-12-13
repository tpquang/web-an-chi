import { useState, type ComponentType } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { BrandLogo } from "../components/BrandMark";
import {
  BagIcon,
  BeadsIcon,
  BookIcon,
  BoxIcon,
  ChartIcon,
  ChatIcon,
  ClipboardIcon,
  DocIcon,
  FactoryIcon,
  FolderIcon,
  HomeIcon,
  ImageIcon,
  LayersIcon,
  PageIcon,
  LogoutIcon,
  PackageIcon,
  SeoIcon,
  ShieldIcon,
  SidebarIcon,
  StoreIcon,
  TagIcon,
  TruckIcon,
  UsersIcon,
  WalletIcon,
} from "../components/icons";
import { ThemeToggle } from "../components/ThemeToggle";
import { useAuth, type PermissionKey } from "../lib/auth";
import { useInboxUnread } from "../lib/use-inbox-unread";
import { useOrderCounts } from "../lib/order-counts";
import { useOrderNotices } from "../lib/use-order-notices";

type NavItem = { to: string; label: string; Icon: ComponentType<{ size?: number }>; perm: PermissionKey | "owner" };
type NavGroup = { label: string; links: NavItem[] };

// Mỗi mục gắn quyền cần để xem; không có quyền thì ẩn khỏi menu. API vẫn chặn riêng
const groups: NavGroup[] = [
  {
    label: "",
    links: [
      { to: "/", label: "Tổng quan", Icon: HomeIcon, perm: "dashboard" },
      { to: "/inbox", label: "Hộp thư", Icon: ChatIcon, perm: "inbox" },
    ],
  },
  {
    label: "Bán hàng",
    links: [
      { to: "/orders", label: "Đơn hàng", Icon: BagIcon, perm: "orders" },
      { to: "/customers", label: "Khách hàng", Icon: UsersIcon, perm: "orders" },
    ],
  },
  {
    label: "Kho",
    links: [
      { to: "/business", label: "Đợt nhập hàng", Icon: TruckIcon, perm: "batches" },
      { to: "/suppliers", label: "Nhà cung cấp", Icon: FactoryIcon, perm: "batches" },
      { to: "/materials", label: "Nguyên liệu", Icon: LayersIcon, perm: "inventory" },
      { to: "/packing", label: "Đóng gói", Icon: PackageIcon, perm: "inventory" },
      { to: "/stocktake", label: "Kiểm kho", Icon: ClipboardIcon, perm: "inventory" },
      { to: "/stock", label: "Sổ kho", Icon: BookIcon, perm: "inventory" },
    ],
  },
  {
    label: "Tài chính",
    links: [
      { to: "/reports", label: "Lợi nhuận", Icon: ChartIcon, perm: "finance" },
      { to: "/expenses", label: "Chi phí phát sinh", Icon: WalletIcon, perm: "finance" },
    ],
  },
  {
    label: "Hàng hoá",
    links: [
      { to: "/products", label: "Sản phẩm", Icon: BoxIcon, perm: "products" },
      { to: "/categories", label: "Danh mục sản phẩm", Icon: TagIcon, perm: "products" },
      { to: "/bead-textures", label: "Vân vật liệu hạt", Icon: BeadsIcon, perm: "products" },
    ],
  },
  {
    label: "Nội dung",
    links: [
      { to: "/home", label: "Trang chủ", Icon: ImageIcon, perm: "home" },
      { to: "/posts", label: "Bài viết", Icon: DocIcon, perm: "posts" },
      { to: "/post-categories", label: "Chủ đề bài viết", Icon: FolderIcon, perm: "posts" },
      { to: "/pages", label: "Trang nội dung", Icon: PageIcon, perm: "posts" },
      { to: "/seo", label: "Cài đặt SEO", Icon: SeoIcon, perm: "home" },
    ],
  },
  {
    label: "Cửa hàng",
    links: [
      { to: "/store", label: "Thông tin cửa hàng", Icon: StoreIcon, perm: "owner" },
      { to: "/staff", label: "Tài khoản, phân quyền", Icon: ShieldIcon, perm: "owner" },
    ],
  },
];

// Menu bên thu gọn chỉ còn icon (từ md). Nhớ lựa chọn trong máy, đổi ngay không animate độ rộng (anchi-motion luật 7)
const SIDEBAR_KEY = "anchi-cms-sidebar";
function readCollapsed() {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === "collapsed";
  } catch {
    return false;
  }
}

export function AdminLayout() {
  const [collapsed, setCollapsed] = useState(readCollapsed);
  function toggleSidebar() {
    const next = !collapsed;
    setCollapsed(next);
    try {
      localStorage.setItem(SIDEBAR_KEY, next ? "collapsed" : "open");
    } catch {}
  }
  const sidebarLabel = collapsed ? "Mở rộng menu" : "Thu gọn menu";
  // Thu gọn: ẩn chữ, tên nhóm (chỉ từ md; mobile vẫn là thanh menu ngang có chữ)
  const hideWhenCollapsed = collapsed ? "md:sr-only" : "";
  const { logout, staff, isOwner, can } = useAuth();
  const unread = useInboxUnread();
  const orderCounts = useOrderCounts();
  useOrderNotices();
  const visible = groups
    .map((g) => ({ ...g, links: g.links.filter((l) => (l.perm === "owner" ? isOwner : can(l.perm))) }))
    .filter((g) => g.links.length > 0);

  return (
    <div className="min-h-dvh bg-paper text-ink md:flex">
      <aside className={`border-b border-line bg-paper md:sticky md:top-0 md:flex md:h-dvh md:flex-none md:flex-col md:border-b-0 ${collapsed ? "md:w-16" : "md:w-[240px]"}`}>
        <div className={`flex h-14 items-center justify-between gap-2 px-4 ${collapsed ? "md:justify-center md:px-2" : "md:px-5"}`}>
          <p className="flex items-center gap-2 text-brand">
            <BrandLogo className={`text-xl ${collapsed ? "md:hidden" : ""}`} />
            {collapsed && <span className="hidden font-logo text-xl md:inline" aria-hidden>A</span>}
            <span className={`text-xs font-semibold ${hideWhenCollapsed}`}>CMS</span>
          </p>
          {/* Mobile không có thanh đầu trang riêng nên nút sáng tối nằm ở đây */}
          <div className="md:hidden">
            <ThemeToggle />
          </div>
        </div>
        <nav aria-label="Menu quản trị" className={`flex gap-1 overflow-x-auto px-4 pb-3 md:flex-1 md:flex-col md:gap-3 md:overflow-y-auto ${collapsed ? "md:px-2" : ""}`}>
          {visible.map((group) => (
            <div key={group.label || "root"} className="flex gap-1 md:flex-col md:gap-0.5">
              {group.label && <p className={`hidden px-3 pb-1 text-xs font-semibold text-ink-3 md:block ${hideWhenCollapsed}`}>{group.label}</p>}
              {group.links.map(({ to, label, Icon }) => {
                const badge =
                  to === "/orders" && (orderCounts?.todo ?? 0) > 0
                    ? { n: orderCounts!.todo, label: `${orderCounts!.todo} đơn cần xử lý`, tone: "bg-wood text-on-wood" }
                    : to === "/inbox" && unread > 0
                      ? { n: unread, label: `${unread} tin chưa đọc`, tone: "bg-err text-surface" }
                      : null;
                return (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === "/"}
                    title={collapsed ? label : undefined}
                    className={({ isActive }) =>
                      `relative inline-flex min-h-10 items-center gap-2.5 rounded-sm px-3 text-sm whitespace-nowrap transition-colors duration-(--d-fast) ${collapsed ? "md:justify-center md:px-0" : ""} ${isActive ? "bg-wood-soft font-medium text-wood" : "text-ink-2 hover:bg-paper-2 hover:text-ink"}`
                    }
                  >
                    <Icon size={18} />
                    <span className={`min-w-0 truncate ${hideWhenCollapsed}`}>{label}</span>
                    {badge && (
                      <span
                        aria-label={badge.label}
                        className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] leading-5 font-semibold ${badge.tone} ${collapsed ? "md:absolute md:top-0.5 md:right-0.5 md:min-w-4 md:px-1 md:text-[10px] md:leading-4" : "ml-auto"}`}
                      >
                        {badge.n}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>
        <div className={`hidden border-t border-line py-3 md:block ${collapsed ? "px-2" : "px-4"}`}>
          <button
            type="button"
            onClick={logout}
            title={collapsed ? "Đăng xuất" : undefined}
            className={`inline-flex min-h-10 w-full items-center gap-2.5 rounded-sm text-left text-sm text-ink-2 hover:bg-paper-2 hover:text-wood ${collapsed ? "justify-center" : "px-3"}`}
          >
            <LogoutIcon size={18} />
            <span className={`truncate ${collapsed ? "sr-only" : ""}`}>Đăng xuất{staff ? ` (${staff.name})` : ""}</span>
          </button>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-(--z-sticky) hidden h-14 items-center justify-between gap-2 border-b border-line bg-paper px-2 md:flex">
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={sidebarLabel}
            aria-expanded={!collapsed}
            title={sidebarLabel}
            className="inline-flex size-11 items-center justify-center rounded-sm text-ink-2 transition-colors duration-(--d-fast) hover:bg-paper-2 hover:text-wood"
          >
            <SidebarIcon size={20} />
          </button>
          <ThemeToggle />
        </header>
        <main className="min-w-0 p-4 md:py-6 md:pr-6 md:pl-4">
          <Outlet />
          <button type="button" onClick={logout} className="mt-10 min-h-11 text-sm text-ink-2 hover:text-wood md:hidden">
            Đăng xuất
          </button>
        </main>
      </div>
    </div>
  );
}
