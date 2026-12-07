"use client";

import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import ProductCard from "@/components/ProductCard";
import { openNewProduct } from "@/lib/ui";
import { tags } from "@/lib/tags";
import type { AdminListItem } from "@/lib/product-form";

// ignora acentos e maiúsculas: "enfeite" acha "Enfeíte"
const norm = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const chip = "rounded-full border px-3 py-1 text-sm transition-colors";

export default function ProductManager({ products }: { products: AdminListItem[] }) {
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState<string | null>(null);
  const [sub, setSub] = useState<string | null>(null);

  const activeTag = tags.find((t) => t.slug === tag) ?? null;

  const filtered = useMemo(() => {
    const q = norm(query.trim());
    return products.filter((p) => {
      if (q && !norm(p.name).includes(q)) return false;
      if (sub) return p.tags.includes(sub);
      if (activeTag) {
        return p.tags.includes(activeTag.slug) || activeTag.subs.some((s) => p.tags.includes(s.slug));
      }
      return true;
    });
  }, [products, query, activeTag, sub]);

  function pickTag(slug: string) {
    setSub(null);
    setTag((prev) => (prev === slug ? null : slug));
  }

  function clearFilters() {
    setQuery("");
    setTag(null);
    setSub(null);
  }

  const hasFilters = query !== "" || tag !== null;

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-vinho">Gerenciar produtos</h1>
        <button
          type="button"
          onClick={openNewProduct}
          className="flex items-center gap-1 rounded-full bg-vinho px-4 py-2 text-sm font-semibold text-linho"
        >
          <Plus className="h-4 w-4" />
          Criar produto
        </button>
      </div>

      <div className="relative mt-4">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cacau/60" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar pelo nome (ex.: gri)"
          className="w-full rounded-full border border-cacau/20 bg-white/60 py-2 pl-9 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-acafrao"
        />
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {tags.map((t) => (
          <button
            key={t.slug}
            type="button"
            onClick={() => pickTag(t.slug)}
            className={`${chip} ${
              tag === t.slug
                ? "border-vinho bg-vinho text-linho"
                : "border-vinho/30 text-vinho hover:bg-vinho/10"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTag && (
        <div className="mt-2 flex flex-wrap gap-2">
          {activeTag.subs.map((s) => (
            <button
              key={s.slug}
              type="button"
              onClick={() => setSub((prev) => (prev === s.slug ? null : s.slug))}
              className={`${chip} text-xs ${
                sub === s.slug
                  ? "border-brasa bg-brasa text-linho"
                  : "border-brasa/40 text-brasa hover:bg-brasa/10"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      )}

      <div className="mt-4 flex items-center gap-3 text-sm text-cacau/70">
        <span>
          {filtered.length} de {products.length} produtos
        </span>
        {hasFilters && (
          <button type="button" onClick={clearFilters} className="font-medium text-vinho hover:underline">
            Limpar filtros
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <p className="py-10 text-center text-sm">Nenhum produto encontrado.</p>
      ) : (
        <ul className="mt-3 grid grid-cols-2 gap-4 md:grid-cols-4">
          {filtered.map((p) => (
            <li key={p.id} className="space-y-1">
              <ProductCard product={p} />
              <p className="px-1 text-xs text-cacau/70">
                <span className={p.stock <= 1 ? "font-semibold text-brasa" : ""}>
                  Estoque: {p.stock}
                </span>
                {!p.active && (
                  <span className="ml-2 rounded bg-cacau/10 px-1.5 py-0.5 font-medium">Oculto</span>
                )}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}