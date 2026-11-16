import { Suspense } from "react";
import Link from "next/link";
import CollectionModal from "@/components/CollectionModal";
import NewCollectionButton from "@/components/NewCollectionButton";
import LoginPrompt from "@/components/LoginPrompt";
import CollectionCard from "@/components/CollectionCard";
import ProductCard from "@/components/ProductCard";
import { getUserId } from "@/lib/auth-server";
import { getCollectionProducts, getCollectionsForUser } from "@/lib/collections";

async function Content() {
  const userId = await getUserId();
  if (!userId) return <LoginPrompt />;

  const all = await getCollectionsForUser(userId);
  const favorites = all.find((c) => c.isDefault);
  if (!favorites) return null;
  const custom = all.filter((c) => !c.isDefault);

  const favoriteProducts =
    favorites.count > 0 ? await getCollectionProducts(favorites.id, userId, 8) : [];

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-vinho">Minhas coleções</h1>
        {custom.length > 0 && <NewCollectionButton variant="icon" />}
      </div>

      <section aria-labelledby="favoritos" className="mt-6">
        {favorites.count === 0 ? (
          <div className="rounded-2xl border border-cacau/10 bg-white/60 p-5">
            <h2 id="favoritos" className="text-lg font-bold">
              Favoritos
            </h2>
            <p className="mt-1 text-sm">
              Você ainda não favoritou nada. Que tal começar pelos preferidos da galera?
            </p>
            <Link
              href="/catalogo/mais-vendidos"
              className="mt-3 inline-block rounded-full bg-vinho px-5 py-2 text-sm font-semibold text-linho"
            >
              Ver preferidos da galera
            </Link>
          </div>
        ) : (
          <>
            <div className="flex items-end justify-between">
              <h2 id="favoritos" className="text-lg font-bold">
                Favoritos
              </h2>
              <Link href={`/colecoes/${favorites.id}`} className="text-sm font-medium text-brasa">
                Ver todos →
              </Link>
            </div>
            <div className="mt-3 flex gap-3 overflow-x-auto pb-2">
              {favoriteProducts.map((p) => (
                <div key={p.id} className="w-40 shrink-0">
                  <ProductCard product={p} />
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      {custom.length === 0 ? (
        <div className="mt-6">
          <NewCollectionButton variant="row" />
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          {custom.map((c) => (
            <CollectionCard key={c.id} collection={c} />
          ))}
        </div>
      )}
    </>
  );
}

export default function ColecoesPage() {
  return (
    <main className="mx-auto max-w-6xl px-3 py-6">
      <Suspense fallback={<p className="text-sm">Carregando...</p>}>
        <Content />
      </Suspense>
      <CollectionModal />
    </main>
  );
}