"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { deleteCollectionAction } from "@/lib/collection-actions";

export default function RemoveCollectionButton({
  collectionId,
  name,
}: {
  collectionId: number;
  name: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function onClick() {
    if (!window.confirm(`Remover a coleção "${name}"? Os produtos continuam na loja.`)) return;
    setPending(true);
    setError("");
    try {
      const res = await deleteCollectionAction(collectionId);
      if (res.ok) router.push("/colecoes");
      else setError(res.error);
    } catch {
      setError("Erro de conexão. Tente novamente.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={onClick}
        disabled={pending}
        className="flex items-center gap-2 rounded-xl bg-brasa px-4 py-2 text-sm font-semibold text-linho disabled:opacity-60"
      >
        <Trash2 className="h-5 w-5" />
        Remover
      </button>
      {error && (
        <p role="alert" className="text-xs text-brasa">
          {error}
        </p>
      )}
    </div>
  );
}