"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Check, Plus, X } from "lucide-react";
import { subscribeSaveTo } from "@/lib/ui";
import { useFavorites } from "@/components/FavoritesProvider";
import { COLLECTION_COLORS } from "@/lib/collection-colors";
import {
  createCollectionAction,
  getPickerAction,
  toggleCollectionItemAction,
} from "@/lib/collection-actions";
import type { PickerCollection } from "@/lib/collections";

export default function SaveToModal() {
  const { markFavorite } = useFavorites();
  const [open, setOpen] = useState(false);
  const [productId, setProductId] = useState<number | null>(null);
  const [list, setList] = useState<PickerCollection[] | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [color, setColor] = useState<string>(COLLECTION_COLORS[0].bg);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(
    () =>
      subscribeSaveTo((id) => {
        setProductId(id);
        setList(null);
        setError("");
        setName("");
        setColor(COLLECTION_COLORS[0].bg);
        setShowForm(false);
        setOpen(true);

        getPickerAction(id)
          .then((rows) => {
            setList(rows);
            // só tem Favoritos? já abre o formulário de nova coleção
            setShowForm(rows.every((c) => c.isDefault));
          })
          .catch(() => {
            setList([]);
            setError("Não foi possível carregar suas coleções.");
          });
      }),
    []
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  function setContains(collection: PickerCollection, value: boolean) {
    setList((prev) =>
      prev ? prev.map((c) => (c.id === collection.id ? { ...c, contains: value } : c)) : prev
    );
    // se mexeu em Favoritos, o coração do card acompanha
    if (collection.isDefault && productId !== null) markFavorite(productId, value);
  }

  async function onToggle(c: PickerCollection) {
    if (productId === null) return;
    setError("");
    const next = !c.contains;
    setContains(c, next); // atualiza na hora

    try {
      const res = await toggleCollectionItemAction(c.id, productId);
      if (res.ok) {
        setContains(c, res.inCollection);
      } else {
        setContains(c, !next);
        setError(res.error);
      }
    } catch {
      setContains(c, !next);
      setError("Erro de conexão. Tente novamente.");
    }
  }

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    if (pending || productId === null) return;
    setPending(true);
    setError("");
    try {
      const res = await createCollectionAction({ name, color, productId });
      if (res.ok) {
        setList((prev) => [
          ...(prev ?? []),
          { id: res.id, name: name.trim(), color, isDefault: false, contains: true },
        ]);
        setName("");
        setShowForm(false);
      } else {
        setError(res.error);
      }
    } catch {
      setError("Erro de conexão. Tente novamente.");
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
      <div className="absolute inset-0 bg-cacau/50" onClick={() => setOpen(false)} />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Salvar em"
        className="relative w-full max-w-md rounded-2xl bg-linho p-6 shadow-xl"
      >
        <button
          type="button"
          aria-label="Fechar"
          onClick={() => setOpen(false)}
          className="absolute right-4 top-4"
        >
          <X className="h-6 w-6" />
        </button>

        <h2 className="pr-8 text-xl font-bold text-vinho">Salvar em</h2>

        <div className="mt-4">
          {list === null ? (
            <p className="text-sm">Carregando...</p>
          ) : (
            <ul className="max-h-64 space-y-1 overflow-y-auto">
              {list.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => onToggle(c)}
                    aria-pressed={c.contains}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-vinho/10"
                  >
                    <span
                      aria-hidden
                      className="h-4 w-4 shrink-0 rounded-full"
                      style={{ backgroundColor: c.color }}
                    />
                    <span className="flex-1 truncate text-sm font-medium">{c.name}</span>
                    <span
                      aria-hidden
                      className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${
                        c.contains ? "border-vinho bg-vinho text-linho" : "border-cacau/30"
                      }`}
                    >
                      {c.contains && <Check className="h-4 w-4" />}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {list !== null && (
          <div className="mt-3 border-t border-cacau/10 pt-3">
            {showForm ? (
              <form onSubmit={onCreate} className="space-y-3">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={30}
                  placeholder="Nome da nova coleção"
                  required
                  className="w-full rounded-xl border border-cacau/20 bg-white/60 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-acafrao"
                />
                <div className="flex flex-wrap gap-3">
                  {COLLECTION_COLORS.map((c) => (
                    <button
                      key={c.bg}
                      type="button"
                      aria-label={c.name}
                      aria-pressed={color === c.bg}
                      onClick={() => setColor(c.bg)}
                      style={{ backgroundColor: c.bg }}
                      className={`h-8 w-8 rounded-full ${
                        color === c.bg ? "ring-2 ring-cacau ring-offset-2 ring-offset-linho" : ""
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="submit"
                  disabled={pending}
                  className="w-full rounded-full bg-vinho py-2 text-sm font-semibold text-linho disabled:opacity-60"
                >
                  {pending ? "Criando..." : "Criar e salvar aqui"}
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setShowForm(true)}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-vinho/10"
              >
                <Plus className="h-5 w-5 text-vinho" />
                <span className="text-sm font-medium">Nova coleção</span>
              </button>
            )}
          </div>
        )}

        {error && (
          <p role="alert" className="mt-3 text-sm text-brasa">
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={() => setOpen(false)}
          className="mt-4 w-full rounded-full border border-vinho py-2 text-sm font-semibold text-vinho"
        >
          Concluído
        </button>
      </div>
    </div>
  );
}