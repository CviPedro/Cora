import { prisma } from "@/lib/prisma";
import { toCards, withImage, type CardProduct } from "@/lib/products";

export type CollectionSummary = {
  id: number;
  name: string;
  color: string;
  isDefault: boolean;
  count: number;
  previews: { id: number; imageUrl: string | null }[];
};

export type PickerCollection = {
    id: number;
    name: string;
    color: string;
    isDefault: boolean;
    contains: boolean; // já está na coleção?
}

export async function getCollectionsForUser(userId: string): Promise<CollectionSummary[]> {
  // garante a coleção padrão "Favoritos"
  await prisma.collection.upsert({
    where: { userId_name: { userId, name: "Favoritos" } },
    update: {},
    create: { userId, name: "Favoritos", color: "#C2542F", isDefault: true },
  });

  const rows = await prisma.collection.findMany({
    where: { userId },
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
    include: {
      _count: { select: { items: true } },
      items: {
        orderBy: { addedAt: "desc" },
        take: 3,
        include: { product: { include: withImage } },
      },
    },
  });

  return rows.map((c) => ({
    id: c.id,
    name: c.name,
    color: c.color,
    isDefault: c.isDefault,
    count: c._count.items,
    previews: c.items.map((i) => ({
      id: i.productId,
      imageUrl: i.product.media[0]?.url ?? null,
    })),
  }));
}

export async function getCollectionProducts(
  collectionId: number,
  userId: string,
  limit?: number
): Promise<CardProduct[]> {
  const items = await prisma.collectionItem.findMany({
    where: { collectionId, collection: { userId }, product: { active: true } },
    orderBy: { addedAt: "desc" },
    take: limit,
    include: { product: { include: withImage } },
  });
  return toCards(items.map((i) => i.product));
}