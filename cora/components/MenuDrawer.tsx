"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { User as AuthUser } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { ChevronRight, Heart, Package, PackagePlus, User, X } from "lucide-react";
import { openAuth, openNewProduct, subscribeMenuOpen } from "@/lib/ui";
import { useIsAdmin } from "@/components/AdminProvider";

import { useAuthUser } from "@/lib/useAuthUser";
import { tags } from "@/lib/tags";

function displayName(user: AuthUser) {
  const meta = user.user_metadata as { name?: string; full_name?: string } | undefined;
  return (meta?.name ?? meta?.full_name ?? user.email ?? "?").trim();
}

export default function MenuDrawer() {
  const [open, setOpen] = useState(false);
  const [subOpen, setSubOpen] = useState(false); // painel de subcategorias (computador)
  const [current, setCurrent] = useState(tags[0].slug); // última tag em foco
  const [expanded, setExpanded] = useState<string | null>(null); // lista aberta (celular)
  const user = useAuthUser();
  const router = useRouter();
  const isAdmin = useIsAdmin();

  function close() {
    setOpen(false);
    setSubOpen(false);
    setExpanded(null);
  }

  function showSub(slug: string) {
    setCurrent(slug);
    setSubOpen(true);
  }

  // abre quando alguém chama openMenu()
  useEffect(() => subscribeMenuOpen(() => setOpen(true)), []);

  // pergunta ao servidor se quem está logado é admin
  

  // Esc fecha e a página de trás não rola
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  async function logout() {
    close();
    await createClient().auth.signOut();
    router.refresh();
  }

  function login() {
    close();
    openAuth("login");
  }

  const active = tags.find((t) => t.slug === current) ?? tags[0];
  const rowClass = "flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-vinho/10";

  return (
    <>
      <div
        aria-hidden
        onClick={close}
        className={`fixed inset-0 z-[60] bg-cacau/50 transition-opacity duration-300 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className={`fixed left-0 top-0 z-[61] flex h-dvh w-full max-w-sm flex-col bg-linho text-cacau shadow-xl transition-[transform,visibility] duration-300 ease-out motion-reduce:transition-none ${
          open ? "visible translate-x-0" : "invisible -translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-cacau/10 p-4">
          <h2 className="text-lg font-bold text-vinho">Menu</h2>
          <button type="button" aria-label="Fechar menu" onClick={close}>
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {/* perfil */}
          <div className="p-4">
            {user === undefined ? (
              <div className="h-11" aria-hidden />
            ) : user ? (
              <Link href="/perfil" onClick={close} className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-acafrao">
                  <User className="h-6 w-6" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{displayName(user)}</span>
                  <span className="block truncate text-xs text-cacau/60">{user.email}</span>
                </span>
              </Link>
            ) : (
              <button type="button" onClick={login} className="flex w-full items-center gap-3 text-left">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-acafrao">
                  <User className="h-6 w-6" />
                </span>
                <span>
                  <span className="block font-semibold">Faça login</span>
                  <span className="block text-xs text-cacau/60">
                    Entre para ver seu perfil e suas coleções
                  </span>
                </span>
              </button>
            )}
          </div>

          {/* coleções */}
          {user ? (
            <Link href="/colecoes" onClick={close} className={rowClass}>
              <Heart className="h-5 w-5" />
              Coleções
            </Link>
          ) : (
            <button type="button" onClick={login} className={rowClass}>
              <Heart className="h-5 w-5" />
              Coleções
            </button>
          )}

          {isAdmin && (
            <>
              <Link href="/admin/produtos" onClick={close} className={rowClass}>
                <Package className="h-5 w-5" />
                Gerenciar produtos
              </Link>
              <button
                type="button"
                onClick={() => {
                  close();
                  openNewProduct();
                }}
                className={rowClass}
              >
                <PackagePlus className="h-5 w-5" />
                Criar produto
              </button>
            </>
          )}

          <hr className="mx-4 mt-2 border-cacau/15" />

          {/* categorias */}
          <section onPointerLeave={(e) => e.pointerType === "mouse" && setSubOpen(false)}>
            <h3 className="px-4 pb-1 pt-4 text-xl font-bold text-vinho">Categorias</h3>

            <ul>
              {tags.map((t) => (
                <li
                  key={t.slug}
                  onPointerEnter={(e) => e.pointerType === "mouse" && showSub(t.slug)}
                >
                  <div
                    className={`flex items-center hover:bg-vinho/10 ${
                      subOpen && current === t.slug ? "bg-vinho/10 text-vinho" : ""
                    }`}
                  >
                    <Link
                      href={`/loja?tag=${t.slug}`}
                      onClick={close}
                      onFocus={() => showSub(t.slug)}
                      className="flex-1 px-4 py-3 text-sm font-medium"
                    >
                      {t.label}
                    </Link>
                    <ChevronRight className="mr-4 hidden h-4 w-4 md:block" />
                    {/* celular: toca na seta para abrir as subcategorias */}
                    <button
                      type="button"
                      aria-label={`Subcategorias de ${t.label}`}
                      aria-expanded={expanded === t.slug}
                      onClick={() => setExpanded(expanded === t.slug ? null : t.slug)}
                      className="px-4 py-3 md:hidden"
                    >
                      <ChevronRight
                        className={`h-4 w-4 transition-transform ${
                          expanded === t.slug ? "rotate-90" : ""
                        }`}
                      />
                    </button>
                  </div>

                  <div
                    className={`grid transition-[grid-template-rows] duration-200 md:hidden ${
                      expanded === t.slug ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                    }`}
                  >
                    <ul className="overflow-hidden bg-vinho/5">
                      {t.subs.map((s) => (
                        <li key={s.slug}>
                          <Link
                            href={`/loja?tag=${t.slug}&sub=${s.slug}`}
                            onClick={close}
                            tabIndex={expanded === t.slug ? 0 : -1}
                            className="block py-2 pl-8 pr-4 text-sm"
                          >
                            {s.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              ))}
            </ul>

            {/* computador: subcategorias deslizam para a direita da barra */}
            <div
              className={`absolute left-full top-0 hidden h-full w-72 overflow-y-auto bg-linho shadow-xl transition-all duration-200 ease-out md:block ${
                subOpen ? "translate-x-0 opacity-100" : "pointer-events-none -translate-x-6 opacity-0"
              }`}
              aria-hidden={!subOpen}
            >
              <h3 className="px-4 pb-1 pt-4 text-xl font-bold text-vinho">{active.label}</h3>
              <ul className="py-2">
                {active.subs.map((s) => (
                  <li key={s.slug}>
                    <Link
                      href={`/loja?tag=${active.slug}&sub=${s.slug}`}
                      onClick={close}
                      tabIndex={subOpen ? 0 : -1}
                      className="block px-4 py-2 text-sm hover:bg-vinho/10 hover:text-vinho"
                    >
                      {s.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>

        {user && (
          <div className="border-t border-cacau/10 p-4">
            <button type="button" onClick={logout} className="text-sm font-medium text-vinho hover:underline">
              Sair
            </button>
          </div>
        )}
      </aside>
    </>
  );
}