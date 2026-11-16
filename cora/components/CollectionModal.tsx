"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { X } from "lucide-react";
import { subscribeNewCollection } from "@/lib/ui";
import { createCollectionAction } from "@/lib/collection-actions";
import { COLLECTION_COLORS } from "@/lib/collection-colors";

export default function CollectionModal() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [color, setColor] = useState<string>(COLLECTION_COLORS[0].bg);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(
    () =>
      subscribeNewCollection(() => {
        setName("");
        setColor(COLLECTION_COLORS[0].bg);
        setError("");
        setOpen(true);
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

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const res = await createCollectionAction({ name, color });
      if (res.ok) setOpen(false);
      else setError(res.error);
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

      <form
        onSubmit={onSubmit}
        role="dialog"
        aria-modal="true"
        aria-label="Nova coleção"
        className="relative w-full max-w-md space-y-4 rounded-2xl bg-linho p-6 shadow-xl"
      >
        <button
          type="button"
          aria-label="Fechar"
          onClick={() => setOpen(false)}
          className="absolute right-4 top-4"
        >
          <X className="h-6 w-6" />
        </button>

        <h2 className="pr-8 text-xl font-bold text-vinho">Nova coleção</h2>

        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={30}
          placeholder="Nome da coleção"
          required
          className="w-full rounded-xl border border-cacau/20 bg-white/60 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-acafrao"
        />

        <div>
          <p className="mb-2 text-sm font-medium">Cor</p>
          <div className="flex flex-wrap gap-3">
            {COLLECTION_COLORS.map((c) => (
              <button
                key={c.bg}
                type="button"
                aria-label={c.name}
                aria-pressed={color === c.bg}
                onClick={() => setColor(c.bg)}
                style={{ backgroundColor: c.bg }}
                className={`h-9 w-9 rounded-full ${
                  color === c.bg ? "ring-2 ring-cacau ring-offset-2 ring-offset-linho" : ""
                }`}
              />
            ))}
          </div>
        </div>

        {error && (
          <p role="alert" className="text-sm text-brasa">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-full bg-vinho py-3 font-semibold text-linho disabled:opacity-60"
        >
          {pending ? "Criando..." : "Criar coleção"}
        </button>
      </form>
    </div>
  );
}