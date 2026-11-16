"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth-server";
import { COLLECTION_COLORS } from "@/lib/collection-colors";
import type { PickerCollection } from "@/lib/collections";

type Result = { ok: true } | { ok: false; error: string };

export async function createCollectionAction(input: {
  name: string;
  color: string;
  productId?: number;
}): Promise<{ ok: true; id: number } | { ok: false; error: string }> {
  const userId = await getUserId();
  if (!userId) return { ok: false, error: "Faça login para criar coleções." };

  const name = (input.name ?? "").trim();
  if (name.length < 1 || name.length > 30) {
    return { ok: false, error: "Dê um nome de até 30 caracteres." };
  }
  if (!COLLECTION_COLORS.some((c) => c.bg === input.color)) {
    return { ok: false, error: "Escolha uma cor." };
  }
  if (name.toLowerCase() === "favoritos") {
    return { ok: false, error: "\"Favoritos\" já existe como coleção padrão." };
  }

  const productId = Number.isInteger(input.productId) ? input.productId : undefined;
  let id: number;

  try {
    const created = await prisma.collection.create({
      data: {
        userId,
        name,
        color: input.color,
        ...(productId ? { items: { create: { productId } } } : {}),
      },
      select: { id: true },
    });
    id = created.id;
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") {
      return { ok: false, error: "Você já tem uma coleção com esse nome." };
    }
    console.error("createCollection error:", e);
    return { ok: false, error: "Não foi possível criar a coleção." };
  }

  revalidatePath("/colecoes", "layout");
  return { ok: true, id };
}

export async function getFavoriteIdsAction(): Promise<number[]> {
  const userId = await getUserId();
  if (!userId) return [];

  const fav = await prisma.collection.findUnique({
    where: { userId_name: { userId, name: "Favoritos" } },
    select: { items: { select: { productId: true } } },
  });
  return fav?.items.map((i) => i.productId) ?? [];
}

export async function toggleFavoriteAction(
  productId: number
): Promise<{ ok: true; favorited: boolean } | { ok: false; error: string }> {
  const userId = await getUserId();
  if (!userId) return { ok: false, error: "Faça login para favoritar." };
  if (!Number.isInteger(productId)) return { ok: false, error: "Produto inválido." };

  const fav = await prisma.collection.upsert({
    where: { userId_name: { userId, name: "Favoritos" } },
    update: {},
    create: { userId, name: "Favoritos", color: "#C2542F", isDefault: true },
  });

  const key = { collectionId_productId: { collectionId: fav.id, productId } };
  let favorited: boolean;

  try {
    const existing = await prisma.collectionItem.findUnique({ where: key });
    if (existing) {
      await prisma.collectionItem.delete({ where: key });
      favorited = false;
    } else {
      await prisma.collectionItem.create({ data: { collectionId: fav.id, productId } });
      favorited = true;
    }
  } catch (e) {
    console.error("toggleFavorite error:", e);
    return { ok: false, error: "Não foi possível atualizar os favoritos." };
  }

  revalidatePath("/colecoes", "layout");
  return { ok: true, favorited };
}

export async function deleteCollectionAction(collectionId: number): Promise<Result> {
  const userId = await getUserId();
  if (!userId) return { ok: false, error: "Faça login para continuar." };

  const col = await prisma.collection.findFirst({ where: { id: collectionId, userId } });
  if (!col) return { ok: false, error: "Coleção não encontrada." };
  if (col.isDefault) return { ok: false, error: "A coleção Favoritos não pode ser removida." };

  await prisma.collection.delete({ where: { id: col.id } });
  revalidatePath("/colecoes", "layout");
  return { ok: true };
}

export async function getPickerAction(productId: number): Promise<PickerCollection[]> {
  const userId = await getUserId();
  if (!userId || !Number.isInteger(productId)) return [];

  await prisma.collection.upsert({
    where: { userId_name: { userId, name: "Favoritos" } },
    update: {},
    create: { userId, name: "Favoritos", color: "#C2542F", isDefault: true },
  });

  const rows = await prisma.collection.findMany({
    where: { userId },
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
    select: {
      id: true,
      name: true,
      color: true,
      isDefault: true,
      items: { where: { productId }, select: { productId: true } },
    },
  });

  return rows.map((c) => ({
    id: c.id,
    name: c.name,
    color: c.color,
    isDefault: c.isDefault,
    contains: c.items.length > 0,
  }));
}

export async function toggleCollectionItemAction(
  collectionId: number,
  productId: number
): Promise<{ ok: true; inCollection: boolean } | { ok: false; error: string }> {
  const userId = await getUserId();
  if (!userId) return { ok: false, error: "Faça login para continuar." };
  if (!Number.isInteger(collectionId) || !Number.isInteger(productId)) {
    return { ok: false, error: "Dados inválidos." };
  }

  const col = await prisma.collection.findFirst({
    where: { id: collectionId, userId },
    select: { id: true },
  });
  if (!col) return { ok: false, error: "Coleção não encontrada." };

  const key = { collectionId_productId: { collectionId: col.id, productId } };
  let inCollection: boolean;

  try {
    const existing = await prisma.collectionItem.findUnique({ where: key });
    if (existing) {
      await prisma.collectionItem.delete({ where: key });
      inCollection = false;
    } else {
      await prisma.collectionItem.create({ data: { collectionId: col.id, productId } });
      inCollection = true;
    }
  } catch (e) {
    console.error("toggleCollectionItem error:", e);
    return { ok: false, error: "Não foi possível atualizar a coleção." };
  }

  revalidatePath("/colecoes", "layout");
  return { ok: true, inCollection };
}