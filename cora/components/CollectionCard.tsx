import Link from "next/link";
import { ChevronRight, Plus } from "lucide-react";
import { colorFg } from "@/lib/collection-colors";
import type { CollectionSummary } from "@/lib/collections";

export default function CollectionCard({ collection }: { collection: CollectionSummary }) {
  const { id, name, color, count, previews } = collection;
  const fg = colorFg(color);
  const empties = Math.max(0, 3 - previews.length);

  return (
    <div
      className="relative flex aspect-square flex-col rounded-2xl p-3"
      style={{ backgroundColor: color, color: fg }}
    >
      {/* o card inteiro leva pra página da coleção */}
      <Link
        href={`/colecoes/${id}`}
        aria-label={`Abrir coleção ${name}`}
        className="absolute inset-0 rounded-2xl"
      />

      <h3 className="truncate text-sm font-bold md:text-base">{name}</h3>

      {count === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
          <p className="text-xs md:text-sm">Esta coleção está vazia</p>
          <Link
            href="/catalogo/mais-vendidos"
            aria-label="Ver preferidos da galera"
            className="relative z-10 flex h-9 w-9 items-center justify-center rounded-full border-2"
            style={{ borderColor: fg }}
          >
            <Plus className="h-5 w-5" />
          </Link>
        </div>
      ) : (
        <div className="mt-2 grid min-h-0 flex-1 grid-cols-2 grid-rows-2 gap-2">
          {previews.map((p) => (
            <div key={p.id} className="min-h-0 overflow-hidden rounded-lg bg-white/30">
              {p.imageUrl && <img src={p.imageUrl} alt="" className="h-full w-full object-cover" />}
            </div>
          ))}
          {Array.from({ length: empties }).map((_, i) => (
            <div key={`empty-${i}`} className="min-h-0 rounded-lg bg-white/10" />
          ))}
          <div className="flex min-h-0 items-center justify-center">
            <ChevronRight className="h-6 w-6" />
          </div>
        </div>
      )}
    </div>
  );
}