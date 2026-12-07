"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Star, X } from "lucide-react";
import { subscribeEditProduct, subscribeNewProduct } from "@/lib/ui";
import { createClient } from "@/lib/supabase/client";
import {
  createProductAction,
  createUploadUrlsAction,
  deleteProductAction,
  getProductForEditAction,
  updateProductAction,
} from "@/lib/product-actions";
import { tags } from "@/lib/tags";
import ConfirmDialog from "@/components/ConfirmDialog";
import {
  DEFAULT_ATTRIBUTES,
  MAX_IMAGES,
  PRODUCT_BUCKET,
  type ProductAttributes,
} from "@/lib/product-form";

type FormState = {
  name: string;
  price: string;
  stock: string;
  category: string;
  description: string;
  active: boolean;
  tagSlugs: string[];
  attrs: ProductAttributes;
};

// foto já salva (url) ou foto nova ainda não enviada (file)
type ImageItem = { key: string; url: string | null; file: File | null; preview: string };

type Confirm = "save" | "discard" | "delete" | null;

const EMPTY_FORM: FormState = {
  name: "",
  price: "",
  stock: "",
  category: "",
  description: "",
  active: true,
  tagSlugs: [],
  attrs: DEFAULT_ATTRIBUTES,
};

// "foto" do formulário: serve para saber se algo mudou desde que o popup abriu
function snapshot(form: FormState, images: ImageItem[]) {
  return JSON.stringify({ form, images: images.map((i) => i.key) });
}

const inputClass =
  "w-full rounded-lg border border-cacau/20 bg-white/60 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-acafrao disabled:opacity-60";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}

function YesNo({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <select
      value={value ? "sim" : "nao"}
      onChange={(e) => onChange(e.target.value === "sim")}
      className={inputClass}
    >
      <option value="sim">Sim</option>
      <option value="nao">Não</option>
    </select>
  );
}

export default function ProductModal() {
  const router = useRouter();
  const seq = useRef(0);
  const [open, setOpen] = useState(false);
  const [productId, setProductId] = useState<number | null>(null); // null = criando
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [images, setImages] = useState<ImageItem[]>([]);
  const [initial, setInitial] = useState(() => snapshot(EMPTY_FORM, []));
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const editing = productId !== null;
  const dirty = open && snapshot(form, images) !== initial;

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function setAttr<K extends keyof ProductAttributes>(key: K, value: ProductAttributes[K]) {
    setForm((prev) => ({ ...prev, attrs: { ...prev.attrs, [key]: value } }));
  }

  // abrir para CRIAR
  useEffect(
    () =>
      subscribeNewProduct(() => {
        setProductId(null);
        setLoading(false);
        setForm(EMPTY_FORM);
        setImages([]);
        setInitial(snapshot(EMPTY_FORM, []));
        setConfirm(null);
        setError("");
        setOpen(true);
      }),
    []
  );

  // abrir para EDITAR: busca tudo que o produto já tem
  useEffect(
    () =>
      subscribeEditProduct((id) => {
        setProductId(id);
        setLoading(true);
        setForm(EMPTY_FORM);
        setImages([]);
        setInitial(snapshot(EMPTY_FORM, []));
        setConfirm(null);
        setError("");
        setOpen(true);

        getProductForEditAction(id)
          .then((res) => {
            if (!res.ok) {
              setError(res.error);
              setLoading(false);
              return;
            }
            const p = res.data;
            const loaded: FormState = {
              name: p.name,
              price: (p.priceCents / 100).toFixed(2).replace(".", ","),
              stock: String(p.stock),
              category: p.categoryName,
              description: p.description,
              active: p.active,
              tagSlugs: p.tags,
              attrs: p.attributes,
            };
            const imgs: ImageItem[] = p.media.map((m) => ({
              key: m.url,
              url: m.url,
              file: null,
              preview: m.url,
            }));
            setForm(loaded);
            setImages(imgs);
            setInitial(snapshot(loaded, imgs));
            setLoading(false);
          })
          .catch(() => {
            setError("Erro de conexão. Tente novamente.");
            setLoading(false);
          });
      }),
    []
  );

  const closeNow = useCallback(() => {
    setOpen(false);
    setConfirm(null);
  }, []);

  // X, "Cancelar", clique fora e Esc: se tem alteração, pergunta antes
  const requestClose = useCallback(() => {
    if (pending) return;
    if (dirty) setConfirm("discard");
    else closeNow();
  }, [pending, dirty, closeNow]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && confirm === null) requestClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, confirm, requestClose]);

  function toggleTag(slug: string) {
    setForm((prev) => ({
      ...prev,
      tagSlugs: prev.tagSlugs.includes(slug)
        ? prev.tagSlugs.filter((s) => s !== slug)
        : [...prev.tagSlugs, slug],
    }));
  }

  function addFiles(list: FileList | null) {
    if (!list) return;
    const room = MAX_IMAGES - images.length;
    const added: ImageItem[] = Array.from(list)
      .slice(0, room)
      .map((file) => ({
        key: `novo-${seq.current++}`,
        url: null,
        file,
        preview: URL.createObjectURL(file),
      }));
    setImages((prev) => [...prev, ...added]);
  }

  function removeImage(index: number) {
    const img = images[index];
    if (img?.file) URL.revokeObjectURL(img.preview);
    setImages((prev) => prev.filter((_, i) => i !== index));
  }

  function moveImage(from: number, to: number) {
    if (to < 0 || to >= images.length) return;
    setImages((prev) => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  }

  // devolve os números já convertidos, ou null (e mostra o erro) se algo estiver errado
  function validate() {
    const priceCents = Math.round(parseFloat(form.price.replace(",", ".")) * 100);
    const stock = parseInt(form.stock, 10);

    let msg = "";
    if (!form.name.trim()) msg = "Informe o nome do produto.";
    else if (!Number.isFinite(priceCents) || priceCents < 1) msg = "Informe um preço válido.";
    else if (!Number.isInteger(stock) || stock < 0) msg = "Informe o estoque.";
    else if (!form.description.trim()) msg = "Informe a descrição.";
    else if (images.length === 0) msg = "Adicione ao menos uma imagem.";

    if (msg) {
      setError(msg);
      return null;
    }
    return { priceCents, stock };
  }

  // 1º passo: botão "Salvar" só valida e abre a pergunta "tem certeza?"
  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (pending || loading) return;
    if (!validate()) return;
    setError("");
    setConfirm("save");
  }

  // 2º passo: depois do "Sim", envia as fotos novas e salva
  async function doSave() {
    const v = validate();
    if (!v) {
      setConfirm(null);
      return;
    }

    setPending(true);
    setError("");
    try {
      // sobe só as fotos novas
      const newItems = images.filter((i) => i.file);
      let uploadedUrls: string[] = [];

      if (newItems.length > 0) {
        const exts = newItems.map((i) => i.file!.name.split(".").pop() ?? "");
        const prep = await createUploadUrlsAction(exts);
        if (!prep.ok) {
          setError(prep.error);
          setConfirm(null);
          return;
        }

        const storage = createClient().storage.from(PRODUCT_BUCKET);
        for (let k = 0; k < newItems.length; k++) {
          const { path, token } = prep.uploads[k];
          const { error: upError } = await storage.uploadToSignedUrl(path, token, newItems[k].file!);
          if (upError) {
            setError("Falha ao enviar uma das imagens. Tente novamente.");
            setConfirm(null);
            return;
          }
        }
        uploadedUrls = prep.uploads.map((u) => u.url);
      }

      // lista final na ordem que está na tela (a primeira é a capa)
      let n = 0;
      const imageUrls = images.map((i) => (i.file ? uploadedUrls[n++] : i.url!));

      const payload = {
        name: form.name,
        description: form.description,
        priceCents: v.priceCents,
        categoryName: form.category,
        tagSlugs: form.tagSlugs,
        attributes: form.attrs,
        imageUrls,
      };

      const res =
        productId === null
          ? await createProductAction({ ...payload, stock: v.stock })
          : await updateProductAction(productId, {
              ...payload,
              stock: v.stock,
              active: form.active,
            });

      if (res.ok) {
        closeNow();
        router.refresh();
      } else {
        setError(res.error);
        setConfirm(null);
      }
    } catch {
      setError("Erro de conexão. Tente novamente.");
      setConfirm(null);
    } finally {
      setPending(false);
    }
  }

  async function doDelete() {
    if (productId === null) return;
    setPending(true);
    setError("");
    try {
      const res = await deleteProductAction(productId);
      if (res.ok) {
        closeNow();
        router.refresh();
      } else {
        setError(res.error);
        setConfirm(null);
      }
    } catch {
      setError("Erro de conexão. Tente novamente.");
      setConfirm(null);
    } finally {
      setPending(false);
    }
  }

  return (
    <div
      aria-hidden={!open}
      className={`fixed inset-0 z-[70] flex items-center justify-center p-4 transition-[opacity,visibility] duration-200 ${
        open ? "visible opacity-100" : "pointer-events-none invisible opacity-0"
      }`}
    >
      <div className="absolute inset-0 bg-cacau/50" onClick={requestClose} />

      <form
        onSubmit={onSubmit}
        role="dialog"
        aria-modal="true"
        aria-label={editing ? "Editar produto" : "Criar produto"}
        className="relative flex max-h-[90dvh] w-full max-w-2xl flex-col rounded-2xl bg-linho text-cacau shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-cacau/10 p-4">
          <h2 className="text-lg font-bold text-vinho">
            {editing ? "Editar produto" : "Criar produto"}
          </h2>
          <button type="button" aria-label="Fechar" onClick={requestClose}>
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-4">
          {loading ? (
            <p className="py-10 text-center text-sm">Carregando produto...</p>
          ) : (
            <>
              <Field label="Nome do produto">
                <input
                  value={form.name}
                  onChange={(e) => setField("name", e.target.value)}
                  maxLength={120}
                  className={inputClass}
                />
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Preço (R$)">
                  <input
                    value={form.price}
                    onChange={(e) => setField("price", e.target.value)}
                    inputMode="decimal"
                    placeholder="49,90"
                    className={inputClass}
                  />
                </Field>
                <Field label="Estoque">
                  <input
                    value={form.stock}
                    onChange={(e) => setField("stock", e.target.value)}
                    inputMode="numeric"
                    placeholder="60"
                    className={inputClass}
                  />
                </Field>
              </div>

              {editing && (
                <Field label="Visível na loja">
                  <YesNo value={form.active} onChange={(v) => setField("active", v)} />
                </Field>
              )}

              <Field label="Categoria">
                <input
                  value={form.category}
                  onChange={(e) => setField("category", e.target.value)}
                  maxLength={60}
                  placeholder="Decoração"
                  className={inputClass}
                />
              </Field>

              <fieldset>
                <legend className="mb-1 text-sm font-medium">Tags</legend>
                <div className="space-y-3 rounded-lg border border-cacau/20 bg-white/40 p-3">
                  {tags.map((t) => (
                    <div key={t.slug}>
                      <label className="flex items-center gap-2 text-sm font-semibold">
                        <input
                          type="checkbox"
                          checked={form.tagSlugs.includes(t.slug)}
                          onChange={() => toggleTag(t.slug)}
                        />
                        {t.label}
                      </label>
                      <div className="ml-6 mt-1 flex flex-wrap gap-x-4 gap-y-1">
                        {t.subs.map((s) => (
                          <label key={s.slug} className="flex items-center gap-2 text-sm">
                            <input
                              type="checkbox"
                              checked={form.tagSlugs.includes(s.slug)}
                              onChange={() => toggleTag(s.slug)}
                            />
                            {s.label}
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </fieldset>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Decoração sazonal">
                  <YesNo
                    value={form.attrs.decoracaoSazonal}
                    onChange={(v) => setAttr("decoracaoSazonal", v)}
                  />
                </Field>
                <Field label="Produto personalizado">
                  <YesNo
                    value={form.attrs.personalizado}
                    onChange={(v) => setAttr("personalizado", v)}
                  />
                </Field>
                <Field label="País de origem">
                  <input
                    value={form.attrs.paisOrigem}
                    onChange={(e) => setAttr("paisOrigem", e.target.value)}
                    className={inputClass}
                  />
                </Field>
                <Field label="Envio de">
                  <input
                    value={form.attrs.envioDe}
                    onChange={(e) => setAttr("envioDe", e.target.value)}
                    className={inputClass}
                  />
                </Field>
                <Field label="Material">
                  <input
                    value={form.attrs.material}
                    onChange={(e) => setAttr("material", e.target.value)}
                    placeholder="Plástico, PETG, PLA"
                    className={inputClass}
                  />
                </Field>
                <Field label="Estilo">
                  <input
                    value={form.attrs.estilo}
                    onChange={(e) => setAttr("estilo", e.target.value)}
                    placeholder="Retrô, Vintage"
                    className={inputClass}
                  />
                </Field>
                <Field label="Quantidade por pacote">
                  <input
                    type="number"
                    min={1}
                    value={form.attrs.quantidadePacote}
                    onChange={(e) =>
                      setAttr("quantidadePacote", Math.max(1, Number(e.target.value) || 1))
                    }
                    className={inputClass}
                  />
                </Field>
                <Field label="Quantidade da embalagem">
                  <input
                    type="number"
                    min={1}
                    value={form.attrs.quantidadeEmbalagem}
                    onChange={(e) =>
                      setAttr("quantidadeEmbalagem", Math.max(1, Number(e.target.value) || 1))
                    }
                    className={inputClass}
                  />
                </Field>
              </div>

              <Field label="Contém Bluetooth, Wi-Fi e/ou tecnologia de radiofrequência?">
                <YesNo value={form.attrs.semFio} onChange={(v) => setAttr("semFio", v)} />
              </Field>

              <Field label="Descrição do produto">
                <textarea
                  value={form.description}
                  onChange={(e) => setField("description", e.target.value)}
                  rows={8}
                  maxLength={5000}
                  className={inputClass}
                />
              </Field>

              <div>
                <p className="mb-1 text-sm font-medium">
                  Imagens ({images.length}/{MAX_IMAGES}) — a primeira é a capa
                </p>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {images.map((img, i) => (
                    <div
                      key={img.key}
                      className="relative aspect-square overflow-hidden rounded-lg bg-rosa-argila/30"
                    >
                      <img src={img.preview} alt="" className="h-full w-full object-cover" />

                      {i === 0 && (
                        <span className="absolute left-1 top-1 rounded bg-vinho px-1.5 py-0.5 text-[10px] font-bold text-linho">
                          Capa
                        </span>
                      )}

                      <button
                        type="button"
                        aria-label="Remover imagem"
                        onClick={() => removeImage(i)}
                        className="absolute right-1 top-1 rounded-full bg-cacau/70 p-0.5 text-linho"
                      >
                        <X className="h-4 w-4" />
                      </button>

                      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-cacau/60 px-1 py-0.5 text-linho">
                        <button
                          type="button"
                          aria-label="Mover para a esquerda"
                          disabled={i === 0}
                          onClick={() => moveImage(i, i - 1)}
                          className="disabled:opacity-30"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        {i > 0 && (
                          <button
                            type="button"
                            aria-label="Tornar capa"
                            title="Tornar capa"
                            onClick={() => moveImage(i, 0)}
                          >
                            <Star className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label="Mover para a direita"
                          disabled={i === images.length - 1}
                          onClick={() => moveImage(i, i + 1)}
                          className="disabled:opacity-30"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}

                  {images.length < MAX_IMAGES && (
                    <label className="flex aspect-square cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-cacau/30 text-2xl text-vinho">
                      +
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        className="hidden"
                        onChange={(e) => {
                          addFiles(e.target.files);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="border-t border-cacau/10 p-4">
          {error && <p className="mb-2 text-sm text-brasa">{error}</p>}
          <div className="flex items-center justify-between gap-2">
            {editing ? (
              <button
                type="button"
                onClick={() => setConfirm("delete")}
                disabled={pending || loading}
                className="text-sm font-medium text-brasa hover:underline disabled:opacity-50"
              >
                Excluir produto
              </button>
            ) : (
              <span />
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={requestClose}
                disabled={pending}
                className="rounded-full border border-vinho px-4 py-2 text-sm font-medium text-vinho disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={pending || loading || !dirty}
                className="rounded-full bg-vinho px-5 py-2 text-sm font-semibold text-linho disabled:opacity-50"
              >
                {editing ? "Salvar alterações" : "Criar produto"}
              </button>
            </div>
          </div>
        </div>
      </form>

      <ConfirmDialog
        open={confirm === "save"}
        title={editing ? "Salvar alterações?" : "Criar produto?"}
        message={
          editing
            ? "Você tem certeza que deseja salvar as alterações neste produto?"
            : "Você tem certeza que deseja criar este produto?"
        }
        confirmLabel="Sim, salvar"
        cancelLabel="Voltar"
        busy={pending}
        onConfirm={doSave}
        onCancel={() => setConfirm(null)}
      />

      <ConfirmDialog
        open={confirm === "discard"}
        title="Descartar alterações?"
        message="As alterações feitas não serão salvas."
        confirmLabel="Descartar"
        cancelLabel="Continuar editando"
        danger
        onConfirm={closeNow}
        onCancel={() => setConfirm(null)}
      />

      <ConfirmDialog
        open={confirm === "delete"}
        title="Excluir produto?"
        message="Esta ação não pode ser desfeita: o produto e as fotos serão apagados."
        confirmLabel="Excluir"
        cancelLabel="Voltar"
        danger
        busy={pending}
        onConfirm={doDelete}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}