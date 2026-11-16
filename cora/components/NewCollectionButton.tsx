"use client";

import { Plus } from "lucide-react";
import { openNewCollection } from "@/lib/ui";

export default function NewCollectionButton({ variant }: { variant: "row" | "icon" }) {
  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={openNewCollection}
        aria-label="Nova coleção"
        className="flex h-10 w-10 items-center justify-center rounded-full bg-vinho text-linho"
      >
        <Plus className="h-6 w-6" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={openNewCollection}
      className="flex w-full items-center justify-between rounded-2xl border-2 border-dashed border-cacau/30 p-4 text-left"
    >
      <span className="text-sm font-medium">Adicione uma nova coleção</span>
      <Plus className="h-6 w-6 text-vinho" />
    </button>
  );
}