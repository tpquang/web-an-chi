import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { RecipePanel } from "../components/business/RecipePanel";
import { ImageList } from "../components/media/ImageList";
import { IndexSwitch } from "../components/IndexSwitch";
import { OgFields } from "../components/OgFields";
import { RowsEditor } from "../components/RowsEditor";
import { Button } from "../components/ui/Button";
import { Field, Input, MoneyInput, Switch, Textarea } from "../components/ui/Field";
import { confirmDialog } from "../components/ui/Modal";
import { PageHeader, Panel } from "../components/ui/Page";
import { Select } from "../components/ui/Select";
import { ErrorState, Skeleton } from "../components/ui/States";
import { showToast } from "../components/ui/Toast";
import { api, errorMessage } from "../lib/api";
import { slugify } from "../lib/format";
import { options, product3dModels, productStatus, productType, type ProductStatus, type ProductType } from "../lib/labels";
import type { Category, Product } from "../lib/types";
import { useLoad } from "../lib/use-load";
import { useSubmit } from "../lib/use-submit";
import { ModelUploadModal } from "../components/ModelUploadModal";
import { useAuth } from "../lib/auth";

type Values = Omit<Product, "id" | "specs" | "images" | "priceVnd" | "modelFile"> & {
  priceVnd: number | null;
  specs: { label: string; value: string }[];
  images: { url: string; alt: string }[];
};

const empty: Values = {
  name: "", slug: "", summary: "", description: "", usage: "", specs: [], priceVnd: null, compareAtPriceVnd: null,
  type: "RETAIL", stock: 0, origin: "", featured: false, requiresDeposit: false, model3d: null, shopeeUrl: "", tiktokUrl: "", status: "DRAFT", metaTitle: "", metaDescription: "", noindex: false, ogTitle: "", ogDescription: "", ogImageUrl: "",
  categoryId: "", images: [],
};

function toValues({ modelFile: _file, ...product }: Product): Values {
  return { ...empty, ...product, specs: product.specs ?? [], images: product.images.map((i) => ({ url: i.url, alt: i.alt ?? "" })) };
}

export function ProductFormPage() {
  const canDelete = useAuth().can("products", "delete");
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = !id;
  const categories = useLoad(() => api.get<Category[]>("/categories"), []);
  const product = useLoad(() => (id ? api.get<Product>(`/products/${id}`) : Promise.resolve(null)), [id]);
  const [values, setValues] = useState<Values>(empty);
  const [slugTouched, setSlugTouched] = useState(false);
  const [modeling, setModeling] = useState(false);
  // Thông tin file 3D giữ riêng: lưu file không tải lại cả form nên không mất phần đang sửa
  const [modelFile, setModelFile] = useState<Product["modelFile"]>(null);
  const { submitting, errors, run } = useSubmit();

  useEffect(() => {
    if (product.state.status === "ready") {
      setValues(product.state.data ? toValues(product.state.data) : empty);
      setModelFile(product.state.data?.modelFile ?? null);
      setSlugTouched(Boolean(product.state.data));
    }
  }, [product.state]);

  const set = <K extends keyof Values>(key: K, value: Values[K]) =>
    setValues((prev) => ({ ...prev, [key]: value, ...(key === "name" && !slugTouched ? { slug: slugify(String(value)) } : {}) }));

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    run(async () => {
      const body = {
        ...values,
        priceVnd: values.priceVnd ?? 0,
        specs: values.specs.filter((s) => s.label.trim() && s.value.trim()),
        images: values.images.filter((i) => i.url.trim()),
      };
      if (isNew) {
        const created = await api.post<{ id: string }>("/products", body);
        showToast("Đã thêm sản phẩm.");
        navigate(`/products/${created.id}`, { replace: true });
      } else {
        await api.put(`/products/${id}`, body);
        showToast("Đã lưu sản phẩm.", { desc: "Website cập nhật sau vài giây." });
      }
    }, "Chưa lưu được sản phẩm");
  }

  async function handleDelete() {
    const ok = await confirmDialog({
      title: "Xoá sản phẩm",
      desc: `"${values.name}" sẽ bị xoá khỏi website. Đơn cũ vẫn giữ tên và giá lúc đặt. Còn hàng trong kho thì phải kiểm kho về 0 trước. Nếu chỉ tạm ngừng bán, bạn nên chuyển trạng thái sang "Tạm ngừng" hoặc "Nháp".`,
      confirmLabel: "Xoá sản phẩm",
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/products/${id}`);
      showToast("Đã xoá sản phẩm.");
      navigate("/products");
    } catch (err) {
      showToast("Chưa xoá được sản phẩm", { type: "error", desc: errorMessage(err) });
    }
  }

  if (product.state.status === "error") return <ErrorState title="Chưa tải được sản phẩm" desc={product.state.error} onRetry={product.reload} />;
  if (product.state.status === "loading") return <Skeleton className={`h-96 ${product.slow ? "" : "invisible"}`} />;

  const categoryOptions = categories.state.status === "ready" ? categories.state.data.map((c) => ({ value: c.id, label: c.name })) : [];
  const text = (key: keyof Values) => ({ value: (values[key] as string | null) ?? "", onChange: (e: { target: { value: string } }) => set(key, e.target.value as never), disabled: submitting });

  return (
    <form onSubmit={handleSubmit} noValidate>
      <PageHeader title={isNew ? "Thêm sản phẩm" : values.name || "Sửa sản phẩm"} back={{ to: "/products", label: "Danh sách sản phẩm" }} />
      <div className="grid gap-6 xl:grid-cols-12 [&>*]:min-w-0">
        <div className="flex flex-col gap-6 xl:col-span-8">
          <Panel title="Thông tin cơ bản">
            <div className="flex flex-col gap-4">
              <div data-field="name"><Field label="Tên sản phẩm" error={errors.name}><Input {...text("name")} /></Field></div>
              <div data-field="slug">
                <Field label="Slug" hint={`Đường dẫn: /san-pham/${values.slug || "..."}`} error={errors.slug}>
                  <Input {...text("slug")} onChange={(e) => { setSlugTouched(true); set("slug", e.target.value); }} />
                </Field>
              </div>
              <Field label="Mô tả ngắn" optional hint="Một câu hiện cạnh giá."><Input {...text("summary")} /></Field>
              <Field label="Mô tả" optional hint="Viết riêng cho An Chi, mỗi đoạn cách một dòng trống. Không hứa công dụng chữa bệnh hay tâm linh.">
                <Textarea {...text("description")} rows={6} />
              </Field>
              <Field label="Cách dùng và bảo quản" optional><Textarea {...text("usage")} rows={3} /></Field>
              <Field label="Xuất xứ" optional hint="Để trống nếu chưa có căn cứ từ nhà cung cấp."><Input {...text("origin")} /></Field>
            </div>
          </Panel>
          <Panel title="Thông số">
            <RowsEditor rows={values.specs} onChange={(rows) => set("specs", rows as Values["specs"])} columns={[{ key: "label", label: "Tên thông số", placeholder: "VD: Cỡ hạt" }, { key: "value", label: "Giá trị", placeholder: "VD: 10mm" }]} addLabel="Thêm thông số" disabled={submitting} />
          </Panel>
          <Panel title="Ảnh">
            <p className="mb-3 text-sm text-ink-2">Ảnh thật của đúng sản phẩm, tỉ lệ 1:1. Ảnh đầu tiên là ảnh chính. Sản phẩm chưa có ảnh sẽ không được Google index.</p>
            <ImageList images={values.images} onChange={(images) => set("images", images)} disabled={submitting} />
            {errors.images && <p role="alert" className="mt-2 text-sm text-err">{errors.images}</p>}
            <div className="mt-4">
              <Field label="Mẫu 3D dựng sẵn" optional hint="Hộp in ảnh dựng bằng code. Trang sản phẩm có thêm nút 3D cạnh nút Ảnh.">
                <Select
                  value={values.model3d ?? ""}
                  onChange={(v) => set("model3d", (v || null) as Values["model3d"])}
                  options={[{ value: "", label: "Không có" }, ...product3dModels]}
                  disabled={submitting}
                />
              </Field>
            </div>
          </Panel>
          {!isNew && id && (
            <Panel title="File 3D tải lên">
              <div className="flex flex-col gap-3 text-sm">
                <p className="text-ink-2">Cho vật có hình phức tạp làm bằng Blender (lư hương, tượng, trầm cảnh). Khách bấm “Xem 3D” trên trang sản phẩm để xoay.</p>
                {modelFile ? (
                  <p className="truncate">Đang dùng: {modelFile.fileName} · {(modelFile.size / 1_000_000).toFixed(1)} MB</p>
                ) : (
                  <p className="text-ink-3">Chưa có file.</p>
                )}
                <div><Button variant="outline" onClick={() => setModeling(true)} disabled={submitting}>{modelFile ? "Đổi hoặc xoá file 3D" : "Tải file .glb"}</Button></div>
              </div>
            </Panel>
          )}
          {modeling && id && (
            <ModelUploadModal
              name={values.name || "sản phẩm"}
              path={`/products/${id}/model`}
              file={modelFile ?? null}
              requirements={["Nên dưới 5 MB, dưới 100.000 tam giác để trang sản phẩm tải nhanh.", "Trục Y hướng lên, gốc toạ độ ở giữa đáy vật.", "Vật liệu PBR, ảnh vân nhúng trong file. Không dùng nén Draco."]}
              onClose={() => setModeling(false)}
              onSaved={() => {
                setModeling(false);
                api.get<Product>(`/products/${id}`).then((p) => setModelFile(p.modelFile ?? null), () => undefined);
              }}
            />
          )}
          {!isNew && id && <RecipePanel productId={id} priceVnd={values.priceVnd ?? 0} />}
          <Panel title="SEO">
            <div className="flex flex-col gap-4">
              <Field label="Tiêu đề trên Google" optional hint={'Để trống thì dùng tên sản phẩm. Website tự thêm " | Trầm Hương An Chi".'} counter={{ value: (values.metaTitle ?? "").length, max: 45 }}><Input {...text("metaTitle")} placeholder={values.name} /></Field>
              <Field label="Mô tả trên Google" optional hint="120–158 ký tự." counter={{ value: (values.metaDescription ?? "").length, max: 158 }}><Textarea {...text("metaDescription")} rows={3} /></Field>
              <IndexSwitch noindex={values.noindex} onChange={(v) => set("noindex", v)} disabled={submitting} />
              {!values.noindex && (values.images.length === 0 || !values.description) && <p className="text-sm text-warn">Sản phẩm chưa có ảnh hoặc mô tả nên web tạm ẩn khỏi Google cho tới khi đủ.</p>}
            </div>
          </Panel>
          <Panel title="Chia sẻ mạng xã hội (Open Graph)">
            <OgFields
              values={{ ogTitle: values.ogTitle ?? "", ogDescription: values.ogDescription ?? "", ogImageUrl: values.ogImageUrl ?? "" }}
              set={(key, value) => set(key, value)}
              fallback={{
                title: values.metaTitle || values.name,
                description: values.metaDescription || values.summary || values.description || "",
                image: values.images[0]?.url || null,
                imageHint: "Để trống thì dùng ảnh đầu tiên của sản phẩm.",
              }}
              disabled={submitting}
            />
          </Panel>
        </div>

        <div className="flex flex-col gap-6 xl:col-span-4">
          <Panel title="Bán hàng">
            <div className="flex flex-col gap-4">
              <div data-field="type"><Field label="Loại sản phẩm" hint={values.type === "SUPPLY" ? "Dùng nội bộ như hộp ship, không hiện trên web." : values.type === "CUSTOM" ? "Giá tự tính theo bảng giá hạt khi đóng gói xong." : "Để giá 0 nếu chưa định giá, sản phẩm sẽ chưa hiện trên web."}><Select value={values.type} onChange={(v) => set("type", v as ProductType)} options={options(productType)} disabled={submitting} /></Field></div>
              <div data-field="status"><Field label="Trạng thái"><Select value={values.status} onChange={(v) => set("status", v as ProductStatus)} options={options(productStatus)} disabled={submitting} /></Field></div>
              <div data-field="categoryId"><Field label="Danh mục" error={errors.categoryId ? "Bạn chọn một danh mục." : undefined}><Select value={values.categoryId || null} onChange={(v) => set("categoryId", v)} options={categoryOptions} placeholder="Chọn danh mục" disabled={submitting} /></Field></div>
              <div data-field="priceVnd"><Field label="Giá bán" error={errors.priceVnd ? "Bạn nhập giá bán." : undefined}><MoneyInput value={values.priceVnd} onChange={(v) => set("priceVnd", v)} disabled={submitting} /></Field></div>
              <div data-field="compareAtPriceVnd"><Field label="Giá trước đây" optional hint="Chỉ nhập khi đã thực sự bán ở giá này." error={errors.compareAtPriceVnd}><MoneyInput value={values.compareAtPriceVnd} onChange={(v) => set("compareAtPriceVnd", v)} disabled={submitting} /></Field></div>
              {values.type === "CUSTOM" ? (
                <p className="text-sm text-ink-2">Tồn kho tính từ số hạt trong kho: còn bán được {values.stock} vòng.</p>
              ) : (
                <div data-field="stock">
                  <Field label="Tồn kho" hint="Sửa thẳng ở đây cũng được ghi vào sổ kho. Nên đóng gói hoặc dùng Kiểm kho để biết lý do." error={errors.stock}>
                    <Input inputMode="numeric" value={String(values.stock)} onChange={(e) => set("stock", Number(e.target.value.replace(/\D/g, "")) || 0)} disabled={submitting} className="text-right tabular-nums" />
                  </Field>
                </div>
              )}
              <Switch checked={values.featured} onChange={(v) => set("featured", v)} label="Nổi bật ở trang chủ, tối đa 4 sản phẩm" disabled={submitting} />
              <Switch checked={values.requiresDeposit} onChange={(v) => set("requiresDeposit", v)} label="Cần đặt cọc (hàng đặt làm, giá trị cao)" disabled={submitting} />
            </div>
          </Panel>
          <Panel title="Kênh bán khác">
            <div className="flex flex-col gap-4">
              <div data-field="shopeeUrl"><Field label="Link Shopee" optional error={errors.shopeeUrl}><Input {...text("shopeeUrl")} placeholder="https://shopee.vn/..." inputMode="url" /></Field></div>
              <div data-field="tiktokUrl"><Field label="Link TikTok Shop" optional error={errors.tiktokUrl}><Input {...text("tiktokUrl")} placeholder="https://www.tiktok.com/..." inputMode="url" /></Field></div>
            </div>
          </Panel>
          <div className="flex flex-col gap-2 sm:flex-row xl:flex-col">
            <Button type="submit" loading={submitting}>{isNew ? "Thêm sản phẩm" : "Lưu sản phẩm"}</Button>
            {!isNew && canDelete && <Button variant="text" onClick={handleDelete} disabled={submitting} className="text-err">Xoá sản phẩm</Button>}
          </div>
        </div>
      </div>
    </form>
  );
}
