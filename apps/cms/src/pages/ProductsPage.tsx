import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FeaturedToggle } from "../components/FeaturedToggle";
import { NoindexTag } from "../components/IndexSwitch";
import { PlusIcon, SearchIcon } from "../components/icons";
import { confirmDelete, RowActions } from "../components/RowActions";
import { ButtonLink } from "../components/ui/Button";
import { Input } from "../components/ui/Field";
import { DataTable, PageHeader, Pagination, td, tdMoney, th } from "../components/ui/Page";
import { Select } from "../components/ui/Select";
import { EmptyState, ErrorState, TableSkeleton, Tag } from "../components/ui/States";
import { api } from "../lib/api";
import { formatVnd } from "../lib/format";
import { options, productStatus } from "../lib/labels";
import type { Category, ProductRow } from "../lib/types";
import { useLoad } from "../lib/use-load";
import { useQueryState } from "../lib/use-query-state";
import { useAuth } from "../lib/auth";
import { ExcelButtons } from "../components/ExcelDialog";

export function SearchBox({ value, onSearch, label }: { value: string; onSearch: (value: string) => void; label: string }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  // Gõ xong 300ms mới lọc để không gọi API mỗi phím
  useEffect(() => {
    if (text === value) return;
    const timer = setTimeout(() => onSearch(text.trim()), 300);
    return () => clearTimeout(timer);
  }, [text, value, onSearch]);
  return (
    <div className="relative min-w-0 flex-1 sm:max-w-xs">
      <SearchIcon size={18} className="pointer-events-none absolute top-3.5 left-3 text-ink-3" />
      <Input aria-label={label} placeholder={label} value={text} onChange={(e) => setText(e.target.value)} className="pl-11" />
    </div>
  );
}

export function ProductsPage() {
  const canDelete = useAuth().can("products", "delete");
  const query = useQueryState(["q", "status", "category"] as const);
  const categories = useLoad(() => api.get<Category[]>("/categories"), []);
  const { state, slow, reload } = useLoad(() => api.list<ProductRow>(`/products?${query.toQuery({ limit: 20 })}`), [query.toQuery()]);

  const categoryOptions = [
    { value: "", label: "Mọi danh mục" },
    ...(categories.state.status === "ready" ? categories.state.data.map((c) => ({ value: c.id, label: c.name })) : []),
  ];

  async function remove(id: string, name: string, packRuns: number) {
    const packed = packRuns > 0 ? ` ${packRuns} lần đóng gói trong lịch sử bị xoá theo, sổ kho vẫn giữ.` : "";
    const desc = `"${name}" sẽ bị xoá khỏi website. Đơn cũ vẫn giữ tên và giá lúc đặt.${packed} Nếu chỉ tạm ngừng bán, bạn nên chuyển trạng thái sang "Tạm ngừng" hoặc "Nháp".`;
    if (await confirmDelete({ what: "sản phẩm", name, desc, path: `/products/${id}` })) reload();
  }

  return (
    <>
      <PageHeader
        title="Sản phẩm"
        actions={
          <>
            <ExcelButtons path="products" title="sản phẩm" module="products" onImported={reload} />
            <ButtonLink to="/products/new">
              <PlusIcon size={18} /> Thêm sản phẩm
            </ButtonLink>
          </>
        }
      />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <SearchBox label="Tìm theo tên hoặc slug" value={query.values.q} onSearch={(q) => query.set({ q })} />
        <div className="sm:w-48">
          <Select
            ariaLabel="Lọc theo trạng thái"
            value={query.values.status}
            onChange={(status) => query.set({ status })}
            options={[{ value: "", label: "Mọi trạng thái" }, ...options(productStatus)]}
          />
        </div>
        <div className="sm:w-56">
          <Select ariaLabel="Lọc theo danh mục" value={query.values.category} onChange={(category) => query.set({ category })} options={categoryOptions} />
        </div>
      </div>

      {state.status === "loading" && <div className={slow ? "" : "invisible"}><TableSkeleton /></div>}
      {state.status === "error" && <ErrorState title="Chưa tải được danh sách sản phẩm" desc={state.error} onRetry={reload} />}
      {state.status === "ready" && state.data.data.length === 0 && (
        <EmptyState
          title={query.values.q || query.values.status || query.values.category ? "Không có sản phẩm khớp bộ lọc." : "Chưa có sản phẩm nào."}
          desc="Thêm sản phẩm đầu tiên, hoặc bỏ bớt bộ lọc."
          action={<ButtonLink to="/products/new">Thêm sản phẩm</ButtonLink>}
        />
      )}
      {state.status === "ready" && state.data.data.length > 0 && (
        <>
          <DataTable
            head={
              <tr>
                <th className={th}>Tên</th>
                <th className={th}>Danh mục</th>
                <th className={`${th} text-right`}>Giá</th>
                <th className={`${th} text-right`}>Tồn kho</th>
                <th className={th}>Trạng thái</th>
                <th className={th}>Nổi bật (tối đa 4)</th>
                <th className={`${th} text-right`}>Thao tác</th>
              </tr>
            }
          >
            {state.data.data.map((product) => (
              <tr key={product.id} className="hover:bg-paper">
                <td className={td}>
                  <Link to={`/products/${product.id}`} className="font-medium hover:text-wood">
                    {product.name}
                  </Link>
                </td>
                <td className={td}>{product.category.name}</td>
                <td className={tdMoney}>{formatVnd(product.priceVnd)}</td>
                <td className={`${tdMoney} ${product.stock === 0 ? "text-err" : ""}`}>{product.stock}</td>
                <td className={td}>
                  <span className="flex flex-wrap gap-1">
                    <Tag tone={productStatus[product.status].tone}>{productStatus[product.status].label}</Tag>
                    <NoindexTag noindex={product.noindex} />
                  </span>
                </td>
                <td className={td}>
                  <FeaturedToggle kind="products" id={product.id} name={product.name} checked={product.featured} onChange={reload} />
                </td>
                <td className={`${td} text-right`}>
                  <RowActions name={product.name} editTo={`/products/${product.id}`} onDelete={!canDelete ? undefined : () => remove(product.id, product.name, product._count?.packRuns ?? 0)} />
                </td>
              </tr>
            ))}
          </DataTable>
          <Pagination page={query.page} totalPages={state.data.meta.totalPages} onPage={(page) => query.set({ page })} />
        </>
      )}
    </>
  );
}
