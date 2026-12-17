import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Button } from "../components/ui/Button";
import { confirmDialog, Modal } from "../components/ui/Modal";
import { DataTable, PageHeader, td, th } from "../components/ui/Page";
import { EmptyState, ErrorState, TableSkeleton, Tag } from "../components/ui/States";
import { showToast } from "../components/ui/Toast";
import { api, errorMessage, publicUrl } from "../lib/api";
import { ACCEPT, centerCrop, checkTexture, clampCrop, exportTexture, MAX_INPUT_MB, MIN_CROP, renderCrop, TEXTURE_SIDE, type CheckResult, type Crop } from "../lib/bead-texture";
import { useLoad } from "../lib/use-load";
import { useAuth } from "../lib/auth";

// three.js chỉ nạp khi mở hộp tải ảnh
const BeadPreview = lazy(() => import("../components/BeadPreview").then((m) => ({ default: m.BeadPreview })));

// Số ảnh vân tối đa mỗi chất liệu, khớp TEXTURE_SPEC.maxPerMaterial ở apps/api/src/modules/admin/admin.bracelet.ts
export const MAX_TEXTURES = 6;

export type BeadTexture = { id: string; version: number; roughness: number; brightness: number; updatedAt: string };

export type TextureRow = {
  material: string;
  finish: string;
  beads: number;
  minMm: number;
  maxMm: number;
  // Ảnh cũ nhất trước; ảnh đầu tiên làm mẫu ở danh sách chọn hạt trên web
  textures: BeadTexture[];
};

export const textureUrl = (t: { id: string; version: number }) => publicUrl(`/bead-textures/${t.id}?v=${t.version}`);
export const loadTextureRows = () => api.get<TextureRow[]>("/bead-textures");
const texturePath = (material: string, id?: string) => `/bead-textures/${encodeURIComponent(material)}${id ? `/${id}` : ""}`;
const date = (iso: string) => new Date(iso).toLocaleDateString("vi-VN");

// Hộp đang mở: thêm ảnh mới (texture null) hoặc sửa một ảnh đã có
export type TextureEdit = { row: TextureRow; texture: BeadTexture | null };

export function BeadTexturesPage() {
  const { state, slow, reload } = useLoad(loadTextureRows, []);
  const [editing, setEditing] = useState<TextureEdit | null>(null);
  // Chất liệu đang mở hộp quản lý nhanh, dòng lấy lại từ dữ liệu mới nhất sau mỗi lần sửa
  const [managing, setManaging] = useState<string | null>(null);
  const managed = state.status === "ready" ? state.data.find((r) => r.material === managing) : undefined;

  return (
    <>
      <PageHeader
        title="Vân vật liệu hạt"
        desc={`Ảnh vân bọc lên hạt 3D ở trang tự thiết kế vòng, dùng chung cho mọi cỡ hạt cùng chất liệu. Mỗi chất liệu tải được tối đa ${MAX_TEXTURES} ảnh chụp từ các miếng gỗ khác nhau: trên vòng, mỗi hạt lấy ngẫu nhiên một ảnh và xoay một góc khác nên các hạt không giống hệt nhau. Ảnh số 1 làm ảnh hạt ở danh sách chọn. Chất liệu chưa có ảnh thì hạt hiện màu trơn.`}
      />
      {state.status === "loading" && <div className={slow ? "" : "invisible"}><TableSkeleton rows={4} /></div>}
      {state.status === "error" && <ErrorState title="Chưa tải được danh sách chất liệu" desc={state.error} onRetry={reload} />}
      {state.status === "ready" && state.data.length === 0 && <EmptyState title="Chưa có hạt nào." desc="Thêm hạt vào kho trước, chất liệu của hạt sẽ hiện ở đây." />}
      {state.status === "ready" && state.data.length > 0 && (
        <DataTable head={<tr><th className={th}>Chất liệu</th><th className={th}>Ảnh vân</th><th className={th}><span className="sr-only">Thao tác</span></th></tr>}>
          {state.data.map((row) => (
            <tr key={row.material}>
              <td className={td}>
                <span className="font-medium">{row.material}</span>
                <span className="block text-[13px] text-ink-3">{row.beads} loại hạt · {row.minMm === row.maxMm ? `${row.minMm} mm` : `${row.minMm}–${row.maxMm} mm`}</span>
              </td>
              <td className={td}>
                {row.textures.length ? (
                  <TextureStrip row={row} onEdit={(texture) => setEditing({ row, texture })} />
                ) : (
                  <Tag tone={row.finish === "metal" ? "neutral" : "warn"}>{row.finish === "metal" ? "Kim loại không cần ảnh" : "Chưa có ảnh"}</Tag>
                )}
              </td>
              <td className={`${td} text-right whitespace-nowrap`}>
                {row.textures.length > 0 && (
                  <Button variant="outline" size="sm" className="mr-2" onClick={() => setManaging(row.material)}>Sửa, xoá ảnh</Button>
                )}
                <Button variant="secondary" size="sm" disabled={row.textures.length >= MAX_TEXTURES} onClick={() => setEditing({ row, texture: null })}>
                  {row.textures.length ? "Thêm ảnh vân" : "Tải ảnh vân"}
                </Button>
              </td>
            </tr>
          ))}
        </DataTable>
      )}
      {editing && <UploadModal {...editing} onClose={() => setEditing(null)} onChanged={reload} />}
      {managed && <TextureManager row={managed} onClose={() => setManaging(null)} onChanged={reload} />}
    </>
  );
}

// Các ảnh vân của một chất liệu, bấm vào ảnh để chỉnh độ bóng, độ sáng hoặc xoá
export function TextureStrip({ row, onEdit }: { row: TextureRow; onEdit(texture: BeadTexture): void }) {
  const last = row.textures.reduce((a, t) => (t.updatedAt > a ? t.updatedAt : a), row.textures[0].updatedAt);
  return (
    <span className="flex flex-wrap items-center gap-2">
      {row.textures.map((t, i) => (
        <button
          key={t.id}
          type="button"
          onClick={() => onEdit(t)}
          aria-label={`Sửa ảnh vân số ${i + 1} của ${row.material}`}
          title={`Ảnh số ${i + 1}${i === 0 ? " · ảnh hạt ở danh sách chọn" : ""}`}
          className="relative size-11 flex-none rounded-full border border-line transition-colors duration-(--d-fast) hover:border-wood"
        >
          <img src={textureUrl(t)} alt="" width={44} height={44} className="size-full rounded-full object-cover" />
          {i === 0 && <span aria-hidden className="absolute -right-1 -bottom-1 flex size-4 items-center justify-center rounded-full bg-wood text-[10px] font-semibold text-on-wood">1</span>}
        </button>
      ))}
      <span className="text-[13px] text-ink-2">
        {row.textures.length}/{MAX_TEXTURES} ảnh · cập nhật {date(last)}
      </span>
    </span>
  );
}

// Hộp quản lý nhanh ảnh vân của một chất liệu: xem cả bộ, thêm, sửa, xoá ngay tại chỗ.
// Bấm Sửa hay Thêm thì hộp này nhường chỗ cho hộp tải ảnh, đóng hộp đó thì quay lại đây
export function TextureManager({ row, onClose, onChanged }: { row: TextureRow; onClose(): void; onChanged(): void }) {
  const canDelete = useAuth().can("products", "delete");
  // undefined: đang xem danh sách, null: thêm ảnh mới, có ảnh: đang sửa ảnh đó
  const [editing, setEditing] = useState<BeadTexture | null | undefined>(undefined);
  const [deleting, setDeleting] = useState<string | null>(null);
  const full = row.textures.length >= MAX_TEXTURES;

  if (editing !== undefined) return <UploadModal row={row} texture={editing} onClose={() => setEditing(undefined)} onChanged={onChanged} />;

  async function remove(t: BeadTexture, i: number) {
    const alone = row.textures.length === 1;
    if (!(await confirmDialog({ title: `Xoá ảnh vân số ${i + 1}`, desc: alone ? `Đây là ảnh duy nhất, hạt ${row.material} sẽ hiện bằng màu trơn cho tới khi có ảnh mới.` : `Các hạt ${row.material} trên vòng sẽ chia nhau ${row.textures.length - 1} ảnh còn lại.`, confirmLabel: "Xoá ảnh vân", danger: true }))) return;
    setDeleting(t.id);
    try {
      await api.delete(texturePath(row.material, t.id));
      showToast(`Đã xoá ảnh vân số ${i + 1}.`);
      onChanged();
    } catch (err) {
      showToast("Chưa xoá được", { type: "error", desc: errorMessage(err) });
    } finally {
      setDeleting(null);
    }
  }

  return (
    <Modal
      open
      wide
      onClose={onClose}
      title={`Ảnh vân: ${row.material}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Xong</Button>
          <Button onClick={() => setEditing(null)} disabled={full}>{full ? `Đã đủ ${MAX_TEXTURES} ảnh` : "Thêm ảnh vân"}</Button>
        </>
      }
    >
      <p className="mb-4 text-sm text-ink-2">
        {row.textures.length}/{MAX_TEXTURES} ảnh. Sửa để cắt lại, thay ảnh khác, chỉnh độ bóng và độ sáng. Ảnh số 1 làm ảnh hạt ở danh sách chọn trên web.
      </p>
      {row.textures.length === 0 ? (
        <EmptyState title="Chưa có ảnh vân." desc={`Hạt ${row.material} đang hiện bằng màu trơn. Bấm Thêm ảnh vân để tải ảnh.`} />
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {row.textures.map((t, i) => (
            <li key={t.id} className="flex flex-col gap-2 rounded-2xl border border-line p-2">
              <button
                type="button"
                onClick={() => setEditing(t)}
                aria-label={`Sửa ảnh vân số ${i + 1}`}
                className="relative overflow-hidden rounded-xl transition-opacity duration-(--d-fast) hover:opacity-90"
              >
                <img src={textureUrl(t)} alt="" width={240} height={240} loading="lazy" className="aspect-square w-full object-cover" />
                <span className="absolute top-1.5 left-1.5 rounded-full bg-surface/90 px-2 py-0.5 text-xs font-medium shadow-e1">
                  Ảnh {i + 1}{i === 0 ? " · ảnh hạt" : ""}
                </span>
              </button>
              <span className="px-1 text-[13px] text-ink-3">
                {t.roughness < 0.3 ? "Bóng" : t.roughness < 0.6 ? "Bóng nhẹ" : "Mờ"} · {t.brightness === 1 ? "màu gốc" : `${t.brightness > 1 ? "sáng" : "tối"} hơn ${Math.round(Math.abs(t.brightness - 1) * 100)}%`} · {date(t.updatedAt)}
              </span>
              <span className="flex gap-2">
                <Button variant="outline" size="sm" className="flex-1" onClick={() => setEditing(t)}>Sửa</Button>
                {canDelete && (
                  <Button variant="outline" size="sm" className="flex-1" loading={deleting === t.id} disabled={deleting !== null} onClick={() => remove(t, i)}>Xoá</Button>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

// ---- Hộp tải ảnh: yêu cầu, ảnh mẫu, khung cắt, kiểm chất lượng, xem trước hạt 3D.
// Thêm mới chọn được nhiều ảnh một lần: cắt và lưu lần lượt từng ảnh

const SIZES = [6, 8, 10, 12, 14];

export function UploadModal({ row, texture, onClose, onChanged }: TextureEdit & { onClose(): void; onChanged(): void }) {
  const canDelete = useAuth().can("products", "delete");
  // saved: ảnh đang dùng của chính ảnh vân này, nạp sẵn để cắt lại
  const [image, setImage] = useState<{ bitmap: ImageBitmap; name: string; saved?: boolean } | null>(null);
  // Đã cắt lại hay chọn ảnh khác: lưu thì gửi cả ảnh, chưa thì chỉ lưu độ bóng, độ sáng
  const [dirty, setDirty] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [crop, setCrop] = useState<Crop | null>(null);
  const [checks, setChecks] = useState<CheckResult[]>([]);
  const [version, setVersion] = useState(0);
  // Ảnh mới lấy độ bóng, độ sáng của ảnh đầu tiên cùng chất liệu, vì cùng loại hạt thường cùng độ đánh bóng
  const base = texture ?? row.textures[0];
  const [roughness, setRoughness] = useState(base?.roughness ?? (row.finish === "stone" ? 0.15 : 0.5));
  const [brightness, setBrightness] = useState(base?.brightness ?? 1);
  const [outSize, setOutSize] = useState<number | null>(null);
  const [sizeMm, setSizeMm] = useState(() => SIZES.find((s) => s >= row.minMm) ?? 8);
  const [saving, setSaving] = useState(false);
  // Các ảnh chọn cùng lúc còn chờ cắt, và số ảnh đã lưu trong lần mở hộp này
  const [queue, setQueue] = useState<File[]>([]);
  const [total, setTotal] = useState(0);
  const [saved, setSaved] = useState(0);
  const output = useRef<HTMLCanvasElement | null>(null);
  if (!output.current && typeof document !== "undefined") output.current = document.createElement("canvas");
  // Đếm theo số ảnh lúc mở hộp: dòng có thể được tải lại sau mỗi lần lưu, cộng thêm saved sẽ đếm trùng
  const [startCount] = useState(row.textures.length);
  const slots = MAX_TEXTURES - startCount - saved;
  const index = row.textures.findIndex((t) => t.id === texture?.id);

  // Ảnh đang sửa nạp vào khung cắt: kéo phóng to để cắt lại, hoặc chọn ảnh khác để thay
  async function loadSaved() {
    if (!texture) return;
    setFileError(null);
    setDirty(false);
    setOutSize(null);
    try {
      const res = await fetch(textureUrl(texture));
      if (!res.ok) throw new Error(String(res.status));
      const bitmap = await createImageBitmap(await res.blob());
      setImage((prev) => (prev?.bitmap.close(), { bitmap, name: "Ảnh đang dùng", saved: true }));
      setCrop(centerCrop(bitmap.width, bitmap.height));
    } catch {
      setFileError("Chưa tải được ảnh đang dùng để cắt lại. Vẫn chỉnh được độ bóng, độ sáng hoặc chọn ảnh khác để thay.");
    }
  }

  useEffect(() => {
    loadSaved();
  }, [texture]);

  // Đóng hộp thì trả bộ nhớ ảnh
  useEffect(() => () => image?.bitmap.close(), [image]);

  // Ước dung lượng sau nén để thấy ảnh lưu nhẹ bao nhiêu
  useEffect(() => {
    if (!image || !version || !dirty) return;
    const timer = setTimeout(() => exportTexture(output.current!).then((b) => setOutSize(b.size)).catch(() => setOutSize(null)), 400);
    return () => clearTimeout(timer);
  }, [image, version, dirty]);

  // Vẽ lại ảnh cắt và kiểm chất lượng mỗi khi khung cắt đổi, gộp theo khung hình
  useEffect(() => {
    if (!image || !crop) return;
    const frame = requestAnimationFrame(() => {
      renderCrop(image.bitmap, crop, output.current!);
      setVersion((v) => v + 1);
    });
    const timer = setTimeout(() => setChecks(checkTexture(output.current!, crop.side)), 180);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [image, crop]);

  async function load(file: File) {
    setFileError(null);
    setChecks([]);
    setOutSize(null);
    if (!ACCEPT.split(",").includes(file.type)) return setFileError(`${file.name}: chỉ nhận ảnh JPG, PNG hoặc WebP.`);
    if (file.size > MAX_INPUT_MB * 1024 * 1024) return setFileError(`${file.name}: ảnh nặng quá ${MAX_INPUT_MB} MB.`);
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      const short = Math.min(bitmap.width, bitmap.height);
      if (short < MIN_CROP) {
        bitmap.close();
        return setFileError(`${file.name} chỉ ${bitmap.width}×${bitmap.height} px. Cạnh ngắn cần ít nhất ${MIN_CROP} px (tốt nhất từ ${TEXTURE_SIDE} px), bạn chụp lại bằng camera điện thoại ở chất lượng cao nhất.`);
      }
      setImage((prev) => (prev?.bitmap.close(), { bitmap, name: file.name }));
      setCrop(centerCrop(bitmap.width, bitmap.height));
    } catch {
      setFileError(`Không đọc được ${file.name}. Bạn thử xuất lại sang JPG.`);
    }
  }

  // Chọn một hay nhiều ảnh. Quá số chỗ còn lại thì bỏ các ảnh cuối và báo rõ
  async function pick(list: FileList | File[] | null | undefined) {
    const files = [...(list ?? [])];
    if (!files.length) return;
    // Sửa ảnh: ảnh chọn mới thay vào chỗ ảnh này, giữ số thứ tự
    if (texture) {
      await load(files[0]);
      setDirty(true);
      return;
    }
    const taken = files.slice(0, Math.max(slots, 0));
    if (!taken.length) return setFileError(`Chất liệu này đã đủ ${MAX_TEXTURES} ảnh vân. Xoá bớt ảnh cũ rồi thêm lại.`);
    setQueue(taken.slice(1));
    setTotal(taken.length);
    await load(taken[0]);
    if (taken.length < files.length) setFileError(`Chỉ thêm được ${taken.length} ảnh nữa (tối đa ${MAX_TEXTURES} ảnh mỗi chất liệu), đã bỏ ${files.length - taken.length} ảnh cuối.`);
  }

  // Sang ảnh kế tiếp trong hàng chờ, hết thì đóng hộp
  function next() {
    const [file, ...rest] = queue;
    if (!file) return onClose();
    setQueue(rest);
    // Bỏ ảnh vừa lưu khỏi khung ngay, để ảnh kế tiếp đọc lỗi thì không lỡ lưu lại ảnh cũ
    setImage((prev) => (prev?.bitmap.close(), null));
    setCrop(null);
    load(file);
  }

  const blocking = checks.some((c) => c.level === "error");
  const ready = Boolean(image && crop && checks.length && !blocking);
  const changeCrop = (c: Crop) => {
    if (!image) return;
    setCrop(clampCrop(c, image.bitmap.width, image.bitmap.height));
    setDirty(true);
  };
  const step = total > 1 ? total - queue.length : 0;

  async function save() {
    if (!ready) return;
    setSaving(true);
    try {
      const blob = await exportTexture(output.current!);
      await api.upload(`${texturePath(row.material)}?roughness=${roughness}&brightness=${brightness}`, blob, "POST");
      showToast(step ? `Đã lưu ảnh vân ${step}/${total} của ${row.material}.` : `Đã thêm ảnh vân ${row.material}.`);
      setSaved((n) => n + 1);
      onChanged();
      next();
    } catch (err) {
      showToast("Chưa lưu được ảnh vân", { type: "error", desc: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  // Sửa ảnh: có cắt lại hay thay ảnh thì gửi ảnh mới (PUT), không thì chỉ lưu độ bóng, độ sáng
  async function saveEdit() {
    if (!texture || (dirty && !ready)) return;
    setSaving(true);
    try {
      if (dirty) {
        const blob = await exportTexture(output.current!);
        await api.upload(`${texturePath(row.material, texture.id)}?roughness=${roughness}&brightness=${brightness}`, blob, "PUT");
        showToast(`Đã thay ảnh vân số ${index + 1}.`);
      } else {
        await api.patch(texturePath(row.material, texture.id), { roughness, brightness });
        showToast("Đã lưu độ bóng và độ sáng.");
      }
      onChanged();
      onClose();
    } catch (err) {
      showToast("Chưa lưu được", { type: "error", desc: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!texture) return;
    const alone = row.textures.length === 1;
    if (!(await confirmDialog({ title: `Xoá ảnh vân số ${index + 1}`, desc: alone ? `Đây là ảnh duy nhất, hạt ${row.material} sẽ hiện bằng màu trơn cho tới khi có ảnh mới.` : `Các hạt ${row.material} trên vòng sẽ chia nhau ${row.textures.length - 1} ảnh còn lại.`, confirmLabel: "Xoá ảnh vân", danger: true }))) return;
    setSaving(true);
    try {
      await api.delete(texturePath(row.material, texture.id));
      showToast("Đã xoá ảnh vân.");
      onChanged();
      onClose();
    } catch (err) {
      showToast("Chưa xoá được", { type: "error", desc: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  const title = texture ? `Ảnh vân số ${index + 1}: ${row.material}` : `Thêm ảnh vân: ${row.material}${step ? ` · ảnh ${step}/${total}` : ""}`;

  return (
    <Modal
      open
      wide
      onClose={onClose}
      locked={saving}
      title={title}
      footer={
        <>
          {texture && canDelete && (
            <Button variant="text" className="mr-auto text-err" onClick={remove} disabled={saving}>Xoá ảnh này</Button>
          )}
          <Button variant="secondary" onClick={onClose} disabled={saving}>{saved ? "Xong" : "Huỷ"}</Button>
          {!texture && queue.length > 0 && <Button variant="outline" onClick={next} disabled={saving}>Bỏ qua ảnh này</Button>}
          {texture ? (
            <Button onClick={saveEdit} loading={saving} disabled={dirty && !ready}>{dirty ? "Lưu ảnh đã sửa" : "Lưu chỉnh sửa"}</Button>
          ) : (
            <Button onClick={save} loading={saving} disabled={!ready}>{queue.length ? "Lưu, sang ảnh tiếp" : "Lưu ảnh vân"}</Button>
          )}
        </>
      }
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-5">
          {texture && (
            <p className="text-sm text-ink-3">
              Cập nhật {date(texture.updatedAt)}. Kéo thanh phóng to để cắt lại vân từ ảnh đang dùng, hoặc chọn ảnh khác để thay. Ảnh mới giữ số thứ tự {index + 1}.
              {index === 0 && " Ảnh số 1 làm ảnh hạt ở danh sách chọn trên web."}
            </p>
          )}
          {!image ? (
            texture ? (
              fileError ? (
                <FilePicker onPick={pick} error={fileError} slots={1} />
              ) : (
                <p className="flex aspect-square w-full items-center justify-center rounded-2xl border border-line bg-paper-2 text-sm text-ink-3">Đang tải ảnh…</p>
              )
            ) : (
              <>
                <Requirements />
                <FilePicker onPick={pick} error={fileError} slots={slots} />
              </>
            )
          ) : (
            <>
              <CropStage bitmap={image.bitmap} crop={crop!} onChange={changeCrop} />
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium">Phóng to khung cắt</span>
                <input
                  type="range"
                  min={MIN_CROP}
                  max={Math.min(image.bitmap.width, image.bitmap.height)}
                  step={1}
                  // Kéo sang phải là khung nhỏ lại, tức phóng to vân. Ảnh vuông sẵn vẫn phóng được tới gấp đôi
                  value={Math.min(image.bitmap.width, image.bitmap.height) + MIN_CROP - crop!.side}
                  onChange={(e) => {
                    const side = Math.min(image.bitmap.width, image.bitmap.height) + MIN_CROP - Number(e.target.value);
                    const cx = crop!.x + crop!.side / 2;
                    const cy = crop!.y + crop!.side / 2;
                    changeCrop({ side, x: cx - side / 2, y: cy - side / 2 });
                  }}
                  className="accent-(--wood)"
                />
                <span className="text-ink-3">Vân to hay nhỏ trên hạt tuỳ khung cắt. Khung nhỏ thì vân to. So với hạt thật để chọn cho đúng.</span>
              </label>
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <span className="min-w-48 flex-1 truncate text-ink-2">
                  {image.name} · {image.bitmap.width}×{image.bitmap.height}
                  {dirty && outSize !== null && <span className="text-ink-3"> → lưu {TEXTURE_SIDE}×{TEXTURE_SIDE} WebP, khoảng {Math.round(outSize / 1000)} KB</span>}
                </span>
                {texture && dirty && (
                  <button type="button" onClick={loadSaved} className="text-wood underline-offset-4 hover:underline">Về ảnh đang dùng</button>
                )}
                {!queue.length && (
                  <label className="cursor-pointer text-wood underline-offset-4 hover:underline has-focus-visible:outline-2 has-focus-visible:outline-wood">
                    {texture ? "Chọn ảnh khác để thay" : "Chọn ảnh khác"}
                    <input type="file" accept={ACCEPT} multiple={!texture && slots > 1} className="sr-only" onChange={(e) => (pick(e.target.files), (e.target.value = ""))} />
                  </label>
                )}
              </div>
              {fileError && <p role="alert" className="text-sm text-err">{fileError}</p>}
              <Checks checks={checks} />
            </>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-line bg-paper-2">
            <Suspense fallback={<p className="flex size-full items-center justify-center text-sm text-ink-3">Đang dựng hạt 3D…</p>}>
              <BeadPreview source={version ? output.current : null} version={version} sizeMm={sizeMm} roughness={roughness} brightness={brightness} finish={row.finish} />
            </Suspense>
            <p className="pointer-events-none absolute top-2 left-2 rounded-full bg-surface/90 px-3 py-1 text-xs shadow-e1">
              {image && (!image.saved || dirty) ? "Xem trước ảnh mới" : texture ? "Ảnh đang dùng" : "Chưa có ảnh"} · kéo để xoay
            </p>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Cỡ hạt xem trước">
            {SIZES.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={sizeMm === s}
                onClick={() => setSizeMm(s)}
                className="min-h-9 rounded-sm border border-line-strong px-3 text-sm tabular-nums transition-colors duration-(--d-fast) hover:border-wood aria-pressed:border-wood aria-pressed:bg-wood-soft aria-pressed:text-wood"
              >
                {s} mm
              </button>
            ))}
          </div>
          <label className="flex flex-col gap-1 text-sm">
            <span className="flex justify-between font-medium">
              Độ bóng mặt hạt <span className="font-normal text-ink-3">{roughness < 0.3 ? "Bóng" : roughness < 0.6 ? "Bóng nhẹ" : "Mờ"}</span>
            </span>
            <input type="range" min={0.05} max={0.95} step={0.05} value={1 - roughness} onChange={(e) => setRoughness(Math.round((1 - Number(e.target.value)) * 100) / 100)} className="accent-(--wood)" />
            <span className="text-ink-3">Hạt trầm đánh bóng thì kéo sang phải, hạt để mộc thì kéo sang trái.</span>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="flex justify-between font-medium">
              Màu sáng tối <span className="font-normal text-ink-3 tabular-nums">{brightness === 1 ? "Giữ nguyên ảnh" : `${brightness > 1 ? "Sáng" : "Tối"} hơn ${Math.round(Math.abs(brightness - 1) * 100)}%`}</span>
            </span>
            <input type="range" min={0.5} max={1.5} step={0.05} value={brightness} onChange={(e) => setBrightness(Math.round(Number(e.target.value) * 100) / 100)} className="accent-(--wood)" />
            <span className="flex flex-wrap justify-between gap-2 text-ink-3">
              <span>Chỉnh cho hạt 3D giống màu hạt thật. Không cần tải lại ảnh.</span>
              {brightness !== 1 && <button type="button" onClick={() => setBrightness(1)} className="text-wood underline-offset-4 hover:underline">Về mặc định</button>}
            </span>
          </label>
        </div>
      </div>
    </Modal>
  );
}

function Requirements() {
  return (
    <section aria-labelledby="yeu-cau-anh" className="flex flex-col gap-3">
      <h3 id="yeu-cau-anh" className="font-medium">Yêu cầu ảnh</h3>
      <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-sm text-ink-2">
        <li><b className="text-ink">Chụp mặt phẳng của miếng vật liệu</b>, không chụp hạt tròn. Mặt cong làm méo vân và có vệt sáng.</li>
        <li><b className="text-ink">Vân phủ kín khung</b>: không lọt nền, mép miếng gỗ, ngón tay hay bóng điện thoại.</li>
        <li><b className="text-ink">Ánh sáng tản và đều</b>: cạnh cửa sổ ban ngày, không flash, không nắng chiếu thẳng.</li>
        <li><b className="text-ink">Chụp thẳng góc</b>, điện thoại song song mặt gỗ, cách khoảng 15–20 cm, chạm màn hình để lấy nét.</li>
        <li><b className="text-ink">Cạnh ngắn từ {TEXTURE_SIDE} px</b>, file JPG, PNG hoặc WebP dưới {MAX_INPUT_MB} MB. Ảnh chụp điện thoại thường đã đủ.</li>
      </ol>
      <p className="text-sm text-ink-3">
        Không cần chỉnh hay kéo giãn ảnh. Hệ thống tự cắt vuông {TEXTURE_SIDE}×{TEXTURE_SIDE} px và bọc quanh hạt theo chiều lỗ xâu, giống vân thật của hạt khoan. Hai đầu lỗ bị dây che nên không lộ chỗ nối.
      </p>
      <SampleFrames />
    </section>
  );
}

// Ảnh mẫu đúng và sai vẽ bằng canvas theo màu gỗ của thương hiệu
function SampleFrames() {
  const samples = [
    { id: "dung", ok: true, label: "Đúng: vân phủ kín, sáng đều" },
    { id: "hat-tron", ok: false, label: "Sai: chụp hạt tròn" },
    { id: "lot-nen", ok: false, label: "Sai: lọt nền, mép gỗ" },
    { id: "bong-do", ok: false, label: "Sai: sáng một bên" },
  ] as const;
  return (
    <ul className="grid grid-cols-4 gap-2">
      {samples.map((s) => (
        <li key={s.id} className="flex flex-col gap-1">
          <SampleCanvas kind={s.id} />
          <span className={`text-xs leading-tight ${s.ok ? "text-ok" : "text-err"}`}>{s.label}</span>
        </li>
      ))}
    </ul>
  );
}

function SampleCanvas({ kind }: { kind: "dung" | "hat-tron" | "lot-nen" | "bong-do" }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const css = getComputedStyle(canvas);
    const tone = (name: string) => css.getPropertyValue(name).trim();
    const W = 120;
    canvas.width = W;
    canvas.height = W;
    const grainTile = () => {
      ctx.fillStyle = tone("--wood-700");
      ctx.fillRect(0, 0, W, W);
      const shades = [tone("--wood-500"), tone("--wood-800"), tone("--wood-600"), tone("--wood-900")];
      let seed = 7;
      const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 34; i++) {
        ctx.strokeStyle = shades[i % shades.length];
        ctx.globalAlpha = 0.35 + rand() * 0.45;
        ctx.lineWidth = 0.6 + rand() * 2.2;
        ctx.beginPath();
        const y = rand() * W;
        ctx.moveTo(0, y);
        for (let x = 0; x <= W; x += 8) ctx.lineTo(x, y + Math.sin(x / 14 + i) * 3);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };
    if (kind === "hat-tron") {
      ctx.fillStyle = tone("--paper-2");
      ctx.fillRect(0, 0, W, W);
      ctx.save();
      ctx.beginPath();
      ctx.arc(W / 2, W / 2, W * 0.36, 0, Math.PI * 2);
      ctx.clip();
      grainTile();
      const g = ctx.createRadialGradient(W * 0.38, W * 0.36, 2, W / 2, W / 2, W * 0.4);
      g.addColorStop(0, tone("--surface"));
      g.addColorStop(0.18, "transparent");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, W);
      ctx.restore();
    } else if (kind === "lot-nen") {
      ctx.fillStyle = tone("--paper-2");
      ctx.fillRect(0, 0, W, W);
      ctx.save();
      ctx.translate(W * 0.18, W * 0.12);
      ctx.rotate(0.12);
      ctx.beginPath();
      ctx.rect(0, 0, W, W);
      ctx.clip();
      grainTile();
      ctx.restore();
    } else {
      grainTile();
      if (kind === "bong-do") {
        const g = ctx.createLinearGradient(0, 0, W, W);
        g.addColorStop(0, "transparent");
        g.addColorStop(1, tone("--ink"));
        ctx.globalAlpha = 0.75;
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, W);
        ctx.globalAlpha = 1;
      }
    }
  }, [kind]);
  return <canvas ref={ref} aria-hidden className="aspect-square w-full rounded-xl border border-line" />;
}

function FilePicker({ onPick, error, slots }: { onPick(files: FileList | null | undefined): void; error: string | null; slots: number }) {
  const [over, setOver] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      <label
        onDragOver={(e) => (e.preventDefault(), setOver(true))}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => (e.preventDefault(), setOver(false), onPick(e.dataTransfer.files))}
        className={`flex min-h-36 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed p-4 text-center transition-colors duration-(--d-fast) has-focus-visible:outline-2 has-focus-visible:outline-wood ${over ? "border-wood bg-wood-soft" : "border-line-strong hover:border-wood"}`}
      >
        <span className="font-medium">{slots > 1 ? "Chọn một hay nhiều ảnh vân, hoặc kéo ảnh vào đây" : "Chọn ảnh vân hoặc kéo ảnh vào đây"}</span>
        <span className="text-sm text-ink-3">JPG, PNG, WebP · cạnh ngắn từ {TEXTURE_SIDE} px{slots > 1 ? ` · thêm được ${slots} ảnh nữa, cắt lần lượt từng ảnh` : ""}</span>
        <input type="file" accept={ACCEPT} multiple={slots > 1} className="sr-only" onChange={(e) => onPick(e.target.files)} />
      </label>
      {error && <p role="alert" className="text-sm text-err">{error}</p>}
    </div>
  );
}

// Ảnh gốc với khung cắt vuông kéo được; ngoài khung bị phủ tối để thấy rõ phần sẽ dùng
function CropStage({ bitmap, crop, onChange }: { bitmap: ImageBitmap; crop: Crop; onChange(c: Crop): void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const c = canvas.current!;
    const scale = Math.min(1, 900 / Math.max(bitmap.width, bitmap.height));
    c.width = Math.round(bitmap.width * scale);
    c.height = Math.round(bitmap.height * scale);
    c.getContext("2d")!.drawImage(bitmap, 0, 0, c.width, c.height);
  }, [bitmap]);

  function startDrag(event: React.PointerEvent) {
    event.preventDefault();
    const el = event.currentTarget as HTMLElement;
    el.setPointerCapture(event.pointerId);
    const start = { x: event.clientX, y: event.clientY, crop };
    const ratio = bitmap.width / stage.current!.getBoundingClientRect().width;
    const move = (e: PointerEvent) => onChange({ ...start.crop, x: start.crop.x + (e.clientX - start.x) * ratio, y: start.crop.y + (e.clientY - start.y) * ratio });
    const up = () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  }

  function onKey(event: React.KeyboardEvent) {
    const step = (event.shiftKey ? 0.1 : 0.02) * crop.side;
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    const m = moves[event.key];
    if (!m) return;
    event.preventDefault();
    onChange({ ...crop, x: crop.x + m[0], y: crop.y + m[1] });
  }

  const pct = (v: number, total: number) => `${(v / total) * 100}%`;
  return (
    <div ref={stage} className="relative w-full overflow-hidden rounded-2xl border border-line bg-paper-2 select-none" style={{ aspectRatio: `${bitmap.width} / ${bitmap.height}` }}>
      <canvas ref={canvas} aria-hidden className="block size-full" />
      <div
        role="slider"
        tabIndex={0}
        aria-label="Khung cắt ảnh vân, dùng phím mũi tên để dời"
        aria-valuetext={`Khung ${Math.round(crop.side)} px`}
        onPointerDown={startDrag}
        onKeyDown={onKey}
        className="absolute cursor-move touch-none shadow-[0_0_0_9999px_var(--scrim)] outline-2 outline-on-wood focus-visible:outline-wood"
        style={{ left: pct(crop.x, bitmap.width), top: pct(crop.y, bitmap.height), width: pct(crop.side, bitmap.width), height: pct(crop.side, bitmap.height) }}
      >
        {/* Lưới chia ba để căn vân và soi mép */}
        <span aria-hidden className="absolute inset-y-0 left-1/3 w-px bg-on-wood/60" />
        <span aria-hidden className="absolute inset-y-0 left-2/3 w-px bg-on-wood/60" />
        <span aria-hidden className="absolute inset-x-0 top-1/3 h-px bg-on-wood/60" />
        <span aria-hidden className="absolute inset-x-0 top-2/3 h-px bg-on-wood/60" />
        <span className="absolute -top-7 left-0 rounded-full bg-surface px-1.5 py-0.5 text-xs whitespace-nowrap text-ink shadow-e1">Kéo khung vào vùng vân đẹp nhất</span>
      </div>
    </div>
  );
}

function Checks({ checks }: { checks: CheckResult[] }) {
  if (!checks.length) return <p className="text-sm text-ink-3">Đang kiểm ảnh…</p>;
  const tone = { ok: "ok", warn: "warn", error: "err" } as const;
  const label = { ok: "Đạt", warn: "Nên xem lại", error: "Chưa đạt" };
  return (
    <section aria-labelledby="kiem-anh" aria-live="polite">
      <h3 id="kiem-anh" className="mb-2 font-medium">Kiểm tra ảnh</h3>
      <ul className="flex flex-col gap-2">
        {checks.map((c) => (
          <li key={c.label} className="flex items-start gap-2 text-sm">
            <Tag tone={tone[c.level]}>{label[c.level]}</Tag>
            <span><b className="font-medium">{c.label}.</b> <span className="text-ink-2">{c.detail}</span></span>
          </li>
        ))}
      </ul>
      {checks.some((c) => c.level === "error") && <p className="mt-2 text-sm text-err">Sửa các mục chưa đạt thì mới lưu được.</p>}
    </section>
  );
}
