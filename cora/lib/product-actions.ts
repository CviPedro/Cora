"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getAdminEmail } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { tags } from "@/lib/tags";
import { MAX_IMAGES, PRODUCT_BUCKET, type ProductAttributes, type ProductDetail } from "@/lib/product-form";
import { deleteProduct, getProductDetail, updateProduct, type Result } from "@/lib/product-service";

const ALLOWED_EXT = ["jpg", "jpeg", "png", "webp"];

// slug -> nome, para as tags principais e as subcategorias
const knownTags = new Map<string, string>();
for (const t of tags) {
  knownTags.set(t.slug, t.label);
  for (const s of t.subs) knownTags.set(s.slug, s.label);
}

function slugify(text: string) {
  return (
    text
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "produto"
  );
}

function cleanText(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function cleanInt(value: unknown, fallback: number) {
  return Number.isInteger(value) && (value as number) >= 1 ? (value as number) : fallback;
}

export async function isAdminAction(): Promise<boolean> {
  return (await getAdminEmail()) !== null;
}

type UploadResult =
  | { ok: true; uploads: { path: string; token: string; url: string }[] }
  | { ok: false; error: string };

// o servidor só gera os "links de upload"; o arquivo vai direto do navegador para o Storage
export async function createUploadUrlsAction(extensions: string[]): Promise<UploadResult> {
  if (!(await getAdminEmail())) return { ok: false, error: "Sem permissão." };
  if (extensions.length < 1 || extensions.length > MAX_IMAGES) {
    return { ok: false, error: `Envie de 1 a ${MAX_IMAGES} imagens.` };
  }

  const storage = createAdminClient().storage.from(PRODUCT_BUCKET);
  const uploads: { path: string; token: string; url: string }[] = [];

  for (const raw of extensions) {
    const ext = raw.toLowerCase();
    if (!ALLOWED_EXT.includes(ext)) {
      return { ok: false, error: "Use imagens JPG, PNG ou WEBP." };
    }
    const path = `${crypto.randomUUID()}.${ext}`;
    const { data, error } = await storage.createSignedUploadUrl(path);
    if (error || !data) return { ok: false, error: "Não foi possível preparar o upload." };
    uploads.push({ path, token: data.token, url: storage.getPublicUrl(path).data.publicUrl });
  }

  return { ok: true, uploads };
}

type CreateProductInput = {
  name: string;
  description: string;
  priceCents: number;
  stock: number;
  categoryName: string;
  tagSlugs: string[];
  attributes: ProductAttributes;
  imageUrls: string[];
};

export async function createProductAction(
  input: CreateProductInput
): Promise<{ ok: true; id: number } | { ok: false; error: string }> {
  if (!(await getAdminEmail())) return { ok: false, error: "Sem permissão." };

  const name = cleanText(input.name, 120);
  const description = cleanText(input.description, 5000);
  const categoryName = cleanText(input.categoryName, 60);
  const a = input.attributes;

  if (!name) return { ok: false, error: "Informe o nome do produto." };
  if (!description) return { ok: false, error: "Informe a descrição." };
  if (!Number.isInteger(input.priceCents) || input.priceCents < 1 || input.priceCents > 10_000_000) {
    return { ok: false, error: "Preço inválido." };
  }
  if (!Number.isInteger(input.stock) || input.stock < 0 || input.stock > 100_000) {
    return { ok: false, error: "Estoque inválido." };
  }
  if (input.imageUrls.length < 1 || input.imageUrls.length > MAX_IMAGES) {
    return { ok: false, error: "Envie ao menos uma imagem." };
  }

  // só aceita imagens que estão no nosso bucket
  const prefix = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${PRODUCT_BUCKET}/`;
  if (!input.imageUrls.every((u) => typeof u === "string" && u.startsWith(prefix))) {
    return { ok: false, error: "Imagem inválida." };
  }

  const tagSlugs = [...new Set(input.tagSlugs)].filter((s) => knownTags.has(s));

  let slug = slugify(name);
  if (await prisma.product.findUnique({ where: { slug }, select: { id: true } })) {
    slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
  }

  try {
    const product = await prisma.product.create({
      data: {
        name,
        slug,
        description,
        priceCents: input.priceCents,
        attributes: {
          decoracaoSazonal: Boolean(a?.decoracaoSazonal),
          paisOrigem: cleanText(a?.paisOrigem, 60),
          personalizado: Boolean(a?.personalizado),
          quantidadePacote: cleanInt(a?.quantidadePacote, 1),
          material: cleanText(a?.material, 120),
          estilo: cleanText(a?.estilo, 120),
          semFio: Boolean(a?.semFio),
          quantidadeEmbalagem: cleanInt(a?.quantidadeEmbalagem, 1),
          envioDe: cleanText(a?.envioDe, 60),
        },
        ...(categoryName
          ? {
              category: {
                connectOrCreate: {
                  where: { slug: slugify(categoryName) },
                  create: { name: categoryName, slug: slugify(categoryName) },
                },
              },
            }
          : {}),
        media: {
          create: input.imageUrls.map((url, position) => ({ type: "IMAGE" as const, url, position })),
        },
        tags: {
          create: tagSlugs.map((s) => ({
            tag: {
              connectOrCreate: { where: { slug: s }, create: { slug: s, name: knownTags.get(s)! } },
            },
          })),
        },
        ...(input.stock > 0
          ? { stock: { create: { quantity: input.stock, reason: "Estoque inicial" } } }
          : {}),
      },
      select: { id: true },
    });

    revalidatePath("/", "layout");
    return { ok: true, id: product.id };
  } catch (e) {
    console.error("createProduct error:", e);
    return { ok: false, error: "Não foi possível criar o produto." };
  }
}

const NO_PERMISSION = { ok: false, status: 401, error: "Sem permissão." } as const;

export async function getProductForEditAction(id: number): Promise<Result<ProductDetail>> {
  if (!(await getAdminEmail())) return NO_PERMISSION;
  if (!Number.isInteger(id) || id < 1) return { ok: false, status: 400, error: "ID inválido." };
  return getProductDetail(id);
}

export async function updateProductAction(
  id: number,
  input: Record<string, unknown>
): Promise<Result<{ id: number }>> {
  if (!(await getAdminEmail())) return NO_PERMISSION;
  if (!Number.isInteger(id) || id < 1) return { ok: false, status: 400, error: "ID inválido." };
  return updateProduct(id, input);
}

export async function deleteProductAction(id: number): Promise<Result<{ id: number }>> {
  if (!(await getAdminEmail())) return NO_PERMISSION;
  if (!Number.isInteger(id) || id < 1) return { ok: false, status: 400, error: "ID inválido." };
  return deleteProduct(id);
}