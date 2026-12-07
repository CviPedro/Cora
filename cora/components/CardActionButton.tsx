"use client";

import { Paintbrush } from "lucide-react";
import FavoriteButton from "@/components/FavoriteButton";
import { useIsAdmin } from "@/components/AdminProvider";
import { openEditProduct } from "@/lib/ui";

// admin vê o pincel (editar); os demais veem o coração (salvar em coleção)
export default function CardActionButton({
  productId,
  className = "",
}: {
  productId: number;
  className?: string;
}) {
  const isAdmin = useIsAdmin();

  if (!isAdmin) return <FavoriteButton productId={productId} className={className} />;

  return (
    <button
      type="button"
      aria-label="Editar produto"
      aria-haspopup="dialog"
      onClick={() => openEditProduct(productId)}
      className={`flex h-8 w-8 items-center justify-center rounded-full bg-linho/90 shadow ${className}`}
    >
      <Paintbrush className="h-5 w-5 text-vinho" />
    </button>
  );
}