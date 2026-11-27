"use client";

import Link from "next/link";
import { useState } from "react";
import { tags } from "@/lib/tags";

export default function TagBar() {
  // `current` = última tag em foco (mantém o conteúdo durante a animação de saída)
  // `open` = se o painel está visível
  const [current, setCurrent] = useState(tags[0].slug);
  const [open, setOpen] = useState(false);

  const active = tags.find((t) => t.slug === current) ?? tags[0];

  function show(slug: string) {
    setCurrent(slug);
    setOpen(true);
  }

  return (
    <nav
      aria-label="Categorias"
      className="relative border-b border-cacau/10 bg-linho"
      onMouseLeave={() => setOpen(false)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <ul className="mx-auto flex max-w-6xl gap-2 overflow-x-auto whitespace-nowrap px-3 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {tags.map((t) => (
          <li key={t.slug} onMouseEnter={() => show(t.slug)}>
            <Link
              href={`/loja?tag=${t.slug}`}
              onFocus={() => show(t.slug)}
              aria-expanded={open && current === t.slug}
              className={`block rounded-full border border-vinho/30 px-3 py-1 text-sm transition-colors ${
                open && current === t.slug
                  ? "bg-vinho text-linho"
                  : "text-vinho hover:bg-vinho hover:text-linho"
              }`}
            >
              {t.label}
            </Link>
          </li>
        ))}
      </ul>

      {/* Painel de subcategorias: fica fora do <ul> porque o overflow-x-auto cortaria o menu */}
      <div
        className={`absolute inset-x-0 top-full z-30 hidden border-b border-cacau/10 bg-linho shadow-md transition-all duration-200 ease-out md:block ${
          open
            ? "translate-y-0 opacity-100"
            : "pointer-events-none -translate-y-2 opacity-0"
        }`}
        aria-hidden={!open}
      >
        <ul className="mx-auto flex max-w-6xl flex-wrap gap-x-6 gap-y-2 px-3 py-4">
          {active.subs.map((s) => (
            <li key={s.slug}>
              <Link
                href={`/loja?tag=${active.slug}&sub=${s.slug}`}
                tabIndex={open ? 0 : -1}
                className="text-sm text-cacau hover:text-brasa hover:underline"
              >
                {s.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}