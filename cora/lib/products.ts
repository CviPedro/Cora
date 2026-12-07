import { prisma } from "@/lib/prisma";

export type CardProduct = {
  id: number;
  slug: string;
  name: string;
  description: string;
  priceCents: number;
  imageUrl: string | null;
  stock: number; // soma de todos os movimentos de estoque
};

export const withImage = {
  media: { where: { type: "IMAGE" }, orderBy: { position: "asc" }, take: 1 },
} as const;

type CardSource = {
  id: number;
  slug: string;
  name: string;
  description: string;
  priceCents: number;
  media: { url: string }[];
};

// monta os cards já com o estoque (uma única consulta para a lista inteira)
export async function toCards(rows: CardSource[]): Promise<CardProduct[]> {
  if (rows.length === 0) return [];

  const sums = await prisma.stockMovement.groupBy({
    by: ["productId"],
    where: { productId: { in: rows.map((r) => r.id) } },
    _sum: { quantity: true },
  });
  const stockById = new Map(sums.map((s) => [s.productId, s._sum.quantity ?? 0]));

  return rows.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description,
    priceCents: p.priceCents,
    imageUrl: p.media[0]?.url ?? null,
    stock: stockById.get(p.id) ?? 0,
  }));
}

export async function getBestSellers(limit = 16): Promise<CardProduct[]> {
  // soma das quantidades vendidas em pedidos PAGOS, por produto
  const top = await prisma.orderItem.groupBy({
    by: ["productId"],
    where: { order: { status: "PAID" } },
    _sum: { quantity: true },
    orderBy: { _sum: { quantity: "desc" } },
    take: limit,
  });
  const ids = top.map((t) => t.productId);

  const found = await prisma.product.findMany({
    where: { active: true, id: { in: ids } },
    include: withImage,
  });

  // mantém a ordem do ranking
  const byId = new Map(found.map((p) => [p.id, p]));
  const ranked = ids
    .map((id) => byId.get(id))
    .filter((p): p is NonNullable<typeof p> => !!p);

  // enquanto não houver vendas, completa com os produtos mais recentes
  if (ranked.length < limit) {
    const extra = await prisma.product.findMany({
      where: { active: true, id: { notIn: ids } },
      include: withImage,
      orderBy: { createdAt: "desc" },
      take: limit - ranked.length,
    });
    ranked.push(...extra);
  }

  return toCards(ranked);
}

export async function getProductsByIds(ids: number[]): Promise<CardProduct[]> {
  if (ids.length === 0) return [];
  const found = await prisma.product.findMany({
    where: { active: true, id: { in: ids } },
    include: withImage,
  });
  return toCards(found);
}

export async function getRecommended(productIds: number[], limit = 8): Promise<CardProduct[]> {
  if (productIds.length > 0) {
    const tagRows = await prisma.productTag.findMany({
      where: { productId: { in: productIds } },
      select: { tagId: true },
    });
    const tagIds = [...new Set(tagRows.map((t) => t.tagId))];

    if (tagIds.length > 0) {
      const candidates = await prisma.product.findMany({
        where: {
          active: true,
          id: { notIn: productIds },
          tags: { some: { tagId: { in: tagIds } } },
        },
        include: { ...withImage, tags: { select: { tagId: true } } },
      });

      const wanted = new Set(tagIds);
      const scored = candidates
        .map((p) => ({ p, score: p.tags.filter((t) => wanted.has(t.tagId)).length }))
        .sort((a, b) => b.score - a.score);

      if (scored.length > 0) {
        return toCards(scored.slice(0, limit).map(({ p }) => p));
      }
    }
  }
  return getBestSellers(limit);
}