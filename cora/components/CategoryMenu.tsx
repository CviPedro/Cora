"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight, Menu } from "lucide-react";
import { tags } from "@/lib/tags";

export default function CategoryMenu() {
  const [open, setOpen] = useState(false); // painel principal
  const [subOpen, setSubOpen] = useState(false); // painel das subcategorias
  const [current, setCurrent] = useState(tags[0].slug); // última tag em foco

  const active = tags.find((t) => t.slug === current) ?? tags[0];

  function close() {
    setOpen(false);
    setSubOpen(false);
  }

  function showSub(slug: string) {
    setCurrent(slug);
    setSubOpen(true);
  }

  return (
    <div
      className="relative -my-3 shrink-0 py-3"
      // só reage ao mouse; no celular quem abre/fecha é o clique no botão
      onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && close()}
      onKeyDown={(e) => e.key === "Escape" && close()}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) close();
      }}
    >
      <button
        type="button"
        aria-label="Abrir categorias"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => (open ? close() : setOpen(true))}
        className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-linho/10"
      >
        <Menu className="h-6 w-6" />
      </button>

      {/* painel principal: desce com fade */}
      <div
        className={`absolute left-0 top-full z-50 w-56 rounded-b-lg bg-linho text-cacau shadow-lg transition-all duration-200 ease-out ${
          open
            ? "translate-y-0 opacity-100"
            : "pointer-events-none -translate-y-2 opacity-0"
        }`}
        aria-hidden={!open}
      >
        <ul className="py-2">
          {tags.map((t) => (
            <li key={t.slug} onPointerEnter={() => showSub(t.slug)}>
              <Link
                href={`/loja?tag=${t.slug}`}
                tabIndex={open ? 0 : -1}
                onFocus={() => showSub(t.slug)}
                className={`flex items-center justify-between px-4 py-2 text-sm hover:bg-vinho/10 hover:text-vinho ${
                  subOpen && current === t.slug ? "bg-vinho/10 text-vinho" : ""
                }`}
              >
                {t.label}
                <ChevronRight className="h-4 w-4" />
              </Link>
            </li>
          ))}
        </ul>

        {/* subcategorias: deslizam da esquerda para a direita (só em telas md+) */}
        <div
          className={`absolute left-full top-0 hidden min-h-full w-64 rounded-r-lg bg-linho shadow-lg transition-all duration-200 ease-out md:block ${
            open && subOpen
              ? "translate-x-0 opacity-100"
              : "pointer-events-none -translate-x-4 opacity-0"
          }`}
          aria-hidden={!(open && subOpen)}
        >
          <p className="px-4 pt-3 text-xs font-semibold uppercase tracking-wide text-vinho">
            {active.label}
          </p>
          <ul className="py-2">
            {active.subs.map((s) => (
              <li key={s.slug}>
                <Link
                  href={`/loja?tag=${active.slug}&sub=${s.slug}`}
                  tabIndex={open && subOpen ? 0 : -1}
                  className="block px-4 py-2 text-sm hover:bg-vinho/10 hover:text-vinho"
                >
                  {s.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}