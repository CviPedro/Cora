import { Suspense } from "react";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import ProductCard from "@/components/ProductCard";
import { getBestSellers, toCards, withImage, type CardProduct } from "@/lib/products";

function Grid({ title, products }: { title: string; products: CardProduct[] }) {
  return (
    <>
      <h1 className="text-2xl font-bold text-vinho">{title}</h1>
      {products.length === 0 ? (
        <p className="mt-3 text-sm">Nenhum produto encontrado.</p>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </>
  );
}

async function Lista({ params }: { params: Promise<{ filtro: string }> }) {
  const { filtro } = await params;

  if (filtro === "mais-vendidos") {
    return <Grid title="Preferidos da galera" products={await getBestSellers(24)} />;
  }

  const tag = await prisma.tag.findUnique({ where: { slug: filtro } });
  if (!tag) notFound();

  const found = await prisma.product.findMany({
    where: { active: true, tags: { some: { tagId: tag.id } } },
    include: withImage,
    orderBy: { createdAt: "desc" },
  });
    return <Grid title={tag.name} products={await toCards(found)} />;
}

export default function CatalogoPage({ params }: { params: Promise<{ filtro: string }> }) {
  return (
    <main className="mx-auto max-w-6xl px-3 py-6">
      <Suspense fallback={<p className="text-sm">Carregando...</p>}>
        <Lista params={params} />
      </Suspense>
    </main>
  );
}