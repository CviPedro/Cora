"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useAuthUser } from "@/lib/useAuthUser";
import { openAuth } from "@/lib/ui";
import { getFavoriteIdsAction, toggleFavoriteAction } from "@/lib/collection-actions";

type Ctx = {
  loggedIn: boolean;
  isFavorite: (productId: number) => boolean;
  toggle: (productId: number) => Promise<void>;
  markFavorite: (productId: number, value: boolean) => void;
};

const EMPTY = new Set<number>();

const FavoritesContext = createContext<Ctx>({
  loggedIn: false,
  isFavorite: () => false,
  toggle: async () => {},
  markFavorite: () => {},
});

export function useFavorites() {
  return useContext(FavoritesContext);
}

export default function FavoritesProvider({ children }: { children: ReactNode }) {
  const user = useAuthUser();
  const userId = user?.id ?? null;
  const [state, setState] = useState<{ userId: string; ids: Set<number> } | null>(null);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    getFavoriteIdsAction()
      .then((list) => {
        if (!cancelled) setState({ userId, ids: new Set(list) });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const ids = state && state.userId === userId ? state.ids : EMPTY;

  // atualiza só a tela (não fala com o servidor)
  const markFavorite = useCallback(
    (productId: number, value: boolean) => {
      if (!userId) return;
      setState((prev) => {
        const base = prev && prev.userId === userId ? new Set(prev.ids) : new Set<number>();
        if (value) base.add(productId);
        else base.delete(productId);
        return { userId, ids: base };
      });
    },
    [userId]
  );

  const toggle = useCallback(
    async (productId: number) => {
      if (!userId) {
        openAuth("login");
        return;
      }
      const had = ids.has(productId);
      markFavorite(productId, !had); // atualiza a tela na hora

      try {
        const res = await toggleFavoriteAction(productId);
        markFavorite(productId, res.ok ? res.favorited : had);
      } catch {
        markFavorite(productId, had);
      }
    },
    [userId, ids, markFavorite]
  );

  const isFavorite = useCallback((productId: number) => ids.has(productId), [ids]);

  return (
    <FavoritesContext.Provider
      value={{ loggedIn: userId !== null, isFavorite, toggle, markFavorite }}
    >
      {children}
    </FavoritesContext.Provider>
  );
}