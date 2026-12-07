import Link from "next/link";
import type { CardProduct } from "@/lib/products";
import { brl } from "@/lib/format";
import CardActionButton from "@/components/CardActionButton";

export default function ProductCard({ product }: { product: CardProduct }) {
  const soldOut = product.stock <= 0;
  const lastUnit = product.stock === 1;

  return (
    <div className="relative">
      <Link
        href={`/produto/${product.slug}`}
        className="group block overflow-hidden rounded-2xl border border-cacau/10 bg-white/60"
      >
        <div className="aspect-square overflow-hidden bg-rosa-argila/30">
          {product.imageUrl && (
            <img
              src={product.imageUrl}
              alt={product.name}
              className={`h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-110 motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${
                soldOut ? "grayscale" : ""
              }`}
            />
          )}
        </div>
        <div className="p-3">
          <h3 className="text-sm font-semibold">{product.name}</h3>
          <p className="mt-1 line-clamp-2 text-xs text-cacau/70">{product.description}</p>
          {soldOut ? (
            <p className="mt-2 text-sm font-bold uppercase tracking-wide text-cacau/60">Esgotado</p>
          ) : (
            <p className="mt-2 text-sm font-bold text-vinho">{brl(product.priceCents)}</p>
          )}
          {lastUnit && <p className="mt-1 text-xs font-semibold text-red-600">Última unidade</p>}
        </div>
      </Link>
      <CardActionButton productId={product.id} className="absolute right-2 top-2" />
    </div>
  );
}