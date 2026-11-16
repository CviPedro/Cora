import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth-server";
import { getCollectionProducts } from "@/lib/collections";
import ProductCard from "@/components/ProductCard";
import RemoveCollectionButton from "@/components/RemoveCollectionButton";
import LoginPrompt from "@/components/LoginPrompt";

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const collectionId = Number(id);
  if (!Number.isInteger(collectionId)) notFound();

  const userId = await getUserId();
  if (!userId) return <LoginPrompt />;

  const collection = await prisma.collection.findFirst({
    where: { id: collectionId, userId },
  });
  if (!collection) notFound();

  const products = await getCollectionProducts(collection.id, userId);

  return (
    <>
      <Link href="/colecoes" className="inline-flex items-center gap-1 text-sm text-cacau/70">
        <ArrowLeft className="h-4 w-4" />
        Minhas coleções
      </Link>

      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            aria-hidden
            className="h-4 w-4 rounded-full"
            style={{ backgroundColor: collection.color }}
          />
          <h1 className="text-2xl font-bold text-vinho">{collection.name}</h1>
        </div>
        {!collection.isDefault && (
          <RemoveCollectionButton collectionId={collection.id} name={collection.name} />
        )}
      </div>

      {products.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-cacau/10 bg-white/60 p-5">
          <p className="text-sm">Esta coleção está vazia.</p>
          <Link
            href="/catalogo/mais-vendidos"
            className="mt-3 inline-block rounded-full bg-vinho px-5 py-2 text-sm font-semibold text-linho"
          >
            Ver preferidos da galera
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </>
  );
}

export default function ColecaoPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="mx-auto max-w-6xl px-3 py-6">
      <Suspense fallback={<p className="text-sm">Carregando...</p>}>
        <Content params={params} />
      </Suspense>
    </main>
  );
}