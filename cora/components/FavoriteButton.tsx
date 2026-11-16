"use client";

import { Heart } from "lucide-react";
import { useFavorites } from "@/components/FavoritesProvider";
import { openAuth, openSaveTo } from "@/lib/ui";

export default function FavoriteButton({
  productId,
  className = "",
}: {
  productId: number;
  className?: string;
}) {
  const { loggedIn, isFavorite } = useFavorites();
  const active = isFavorite(productId);

  return (
    <button
      type="button"
      aria-label="Salvar em uma coleção"
      aria-haspopup="dialog"
      onClick={() => (loggedIn ? openSaveTo(productId) : openAuth("login"))}
      className={`flex h-8 w-8 items-center justify-center rounded-full bg-linho/90 shadow ${className}`}
    >
      <Heart className={`h-5 w-5 ${active ? "fill-brasa text-brasa" : "text-cacau"}`} />
    </button>
  );
}