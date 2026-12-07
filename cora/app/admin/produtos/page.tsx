import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getAdminEmail } from "@/lib/admin";
import { listProductsForAdmin } from "@/lib/product-service";
import ProductManager from "@/components/ProductManager";

async function Content() {
  // quem não é admin vê a página "não encontrada", como se ela não existisse
  if (!(await getAdminEmail())) notFound();
  const products = await listProductsForAdmin();
  return <ProductManager products={products} />;
}

export default function AdminProdutosPage() {
  return (
    <main className="mx-auto max-w-6xl p-4">
      <Suspense fallback={<p className="py-6 text-sm">Carregando...</p>}>
        <Content />
      </Suspense>
    </main>
  );
}