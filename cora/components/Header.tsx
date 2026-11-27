"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, Search, ShoppingCart } from "lucide-react";
import { openCart } from "@/lib/cart";
import { openMenu } from "@/lib/ui";
import { useCartCount } from "@/lib/useCartCount";

function SearchForm({
  autoFocus = false,
  onDone,
}: {
  autoFocus?: boolean;
  onDone?: () => void;
}) {
  return (
    <form action="/loja" method="get" role="search" onSubmit={onDone}>
      <input
        type="search"
        name="q"
        autoFocus={autoFocus}
        placeholder="Buscar produtos"
        onBlur={onDone}
        onKeyDown={(e) => e.key === "Escape" && onDone?.()}
        className="w-full rounded-full border border-cacau/20 bg-white/60 px-4 py-2 text-sm text-cacau placeholder:text-cacau/60 focus:outline-none focus:ring-2 focus:ring-acafrao"
      />
    </form>
  );
}

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const cartCount = useCartCount();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header
        className={`sticky top-0 z-40 bg-linho text-cacau transition-shadow ${
          scrolled ? "border-b border-cacau/10 shadow-sm" : ""
        }`}
      >
        <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr] items-center p-3">
          {/* esquerda: menu */}
          <div className="flex justify-start">
            <button
              type="button"
              onClick={openMenu}
              aria-label="Abrir menu"
              aria-haspopup="dialog"
              className="-ml-1 p-1"
            >
              <Menu className="h-6 w-6" />
            </button>
          </div>

          {/* centro: logo com texto */}
          <Link href="/" aria-label="Cora, ir para o início" className="flex items-center">
            <img
              src="/imgs/cora_logo-pretas.svg"
              alt="Cora"
              className={`w-auto transition-[height] ${scrolled ? "h-8" : "h-10"}`}
            />
          </Link>

          {/* direita: lupa (só depois de rolar) + carrinho */}
          <div className="flex items-center justify-end gap-4">
            {scrolled && (
              <button
                type="button"
                onClick={() => setSearchOpen((o) => !o)}
                aria-label="Buscar produtos"
                aria-expanded={searchOpen}
              >
                <Search className="h-6 w-6" />
              </button>
            )}

            <button
              type="button"
              onClick={openCart}
              aria-label={`Abrir carrinho${cartCount > 0 ? ` (${cartCount} itens)` : ""}`}
              className="relative"
            >
              <ShoppingCart className="h-6 w-6" />
              {cartCount > 0 && (
                <span className="absolute -right-2 -top-2 min-w-4 rounded-full bg-brasa px-1 text-center text-[10px] font-bold leading-4 text-linho">
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* busca que desce ao clicar na lupa */}
        {scrolled && searchOpen && (
          <div className="absolute inset-x-0 top-full border-b border-cacau/10 bg-linho px-3 py-2 shadow-md">
            <div className="mx-auto max-w-6xl">
              <SearchForm autoFocus onDone={() => setSearchOpen(false)} />
            </div>
          </div>
        )}
      </header>

      {/* busca fixa embaixo do header: não é sticky, então some sozinha quando a página rola */}
      <div className="bg-linho px-3 pb-3">
        <div className="mx-auto max-w-6xl">
          <SearchForm />
        </div>
      </div>
    </>
  );
}