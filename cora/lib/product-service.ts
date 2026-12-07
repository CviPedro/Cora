import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { createAdminClient } from "@/lib/supabase/admin";
import { tags } from "@/lib/tags";
import {
  DEFAULT_ATTRIBUTES,
  MAX_IMAGES,
  PRODUCT_BUCKET,
  type AdminListItem,
  type ProductAttributes,
  type ProductDetail,
} from "@/lib/product-form";
import type { Prisma } from "@/app/generated/prisma/client";

export type Result<T> = { ok: true; data: T } | { ok: false; status: number; error: string };

const ok = <T>(data: T): Result<T> => ({ ok: true, data });
const fail = (status: number, error: string): Result<never> => ({ ok: false, status, error });

export function toResponse<T>(r: Result<T>) {
  return r.ok ? Response.json(r.data) : Response.json({ error: r.error }, { status: r.status });
}

const ALLOWED_EXT = ["jpg", "jpeg", "png", "webp"];
const MAX_FILE_BYTES = 5 * 1024 * 1024;

// slug -> nome, para tags principais e subcategorias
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

function imagePrefix() {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${PRODUCT_BUCKET}/`;
}

// mantém o que veio válido e completa o resto com os valores padrão
function sanitizeAttributes(raw: Record<string, unknown>): ProductAttributes {
  const d = DEFAULT_ATTRIBUTES;
  const bool = (v: unknown, fb: boolean) => (typeof v === "boolean" ? v : fb);
  const text = (v: unknown, fb: string) => (typeof v === "string" ? v.trim().slice(0, 120) : fb);
  const int = (v: unknown, fb: number) => (Number.isInteger(v) && (v as number) >= 1 ? (v as number) : fb);

  return {
    decoracaoSazonal: bool(raw.decoracaoSazonal, d.decoracaoSazonal),
    paisOrigem: text(raw.paisOrigem, d.paisOrigem),
    personalizado: bool(raw.personalizado, d.personalizado),
    quantidadePacote: int(raw.quantidadePacote, d.quantidadePacote),
    material: text(raw.material, d.material),
    estilo: text(raw.estilo, d.estilo),
    semFio: bool(raw.semFio, d.semFio),
    quantidadeEmbalagem: int(raw.quantidadeEmbalagem, d.quantidadeEmbalagem),
    envioDe: text(raw.envioDe, d.envioDe),
  };
}

// só aceita imagens do nosso bucket
function parseImageUrls(raw: unknown): string[] | null {
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > MAX_IMAGES) return null;
  const prefix = imagePrefix();
  if (!raw.every((u) => typeof u === "string" && u.startsWith(prefix))) return null;
  return [...new Set(raw as string[])];
}

function parseTagSlugs(raw: unknown): string[] | null {
  if (!Array.isArray(raw)) return null;
  return [...new Set(raw.filter((s): s is string => typeof s === "string" && knownTags.has(s)))];
}

// apaga os arquivos do Storage (se falhar, só registra: o produto já foi salvo)
async function removeFiles(urls: string[]) {
  const prefix = imagePrefix();
  const paths = urls.filter((u) => u.startsWith(prefix)).map((u) => u.slice(prefix.length));
  if (paths.length === 0) return;
  const { error } = await createAdminClient().storage.from(PRODUCT_BUCKET).remove(paths);
  if (error) console.error("storage remove error:", error);
}

export async function listProducts() {
  const rows = await prisma.product.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      slug: true,
      priceCents: true,
      active: true,
      media: { orderBy: { position: "asc" }, take: 1, select: { url: true } },
    },
  });
  return rows.map(({ media, ...p }) => ({ ...p, imageUrl: media[0]?.url ?? null }));
}

// lista para a página de gestão: inclui estoque, status e tags de cada produto
export async function listProductsForAdmin(): Promise<AdminListItem[]> {
  const [rows, stocks] = await Promise.all([
    prisma.product.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        media: { where: { type: "IMAGE" }, orderBy: { position: "asc" }, take: 1 },
        tags: { include: { tag: { select: { slug: true } } } },
      },
    }),
    prisma.stockMovement.groupBy({ by: ["productId"], _sum: { quantity: true } }),
  ]);

  const stockById = new Map(stocks.map((s) => [s.productId, s._sum.quantity ?? 0]));

  return rows.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description,
    priceCents: p.priceCents,
    imageUrl: p.media[0]?.url ?? null,
    active: p.active,
    stock: stockById.get(p.id) ?? 0,
    tags: p.tags.map((t) => t.tag.slug),
  }));
}

export async function getProductDetail(id: number): Promise<Result<ProductDetail>> {
  const p = await prisma.product.findUnique({
    where: { id },
    include: {
      category: true,
      media: { orderBy: { position: "asc" } },
      tags: { include: { tag: true } },
    },
  });
  if (!p) return fail(404, "Produto não encontrado.");

  const sum = await prisma.stockMovement.aggregate({
    where: { productId: id },
    _sum: { quantity: true },
  });

  return ok({
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description,
    priceCents: p.priceCents,
    active: p.active,
    categoryName: p.category?.name ?? "",
    stock: sum._sum.quantity ?? 0,
    attributes: sanitizeAttributes((p.attributes as Record<string, unknown> | null) ?? {}),
    media: p.media.map((m) => ({ id: m.id, url: m.url, position: m.position })),
    tags: p.tags.map((t) => t.tag.slug),
  });
}

export async function uploadImages(files: File[]): Promise<Result<{ urls: string[] }>> {
  if (files.length < 1 || files.length > MAX_IMAGES) {
    return fail(400, `Envie de 1 a ${MAX_IMAGES} imagens (campo "files").`);
  }

  const storage = createAdminClient().storage.from(PRODUCT_BUCKET);
  const urls: string[] = [];

  for (const file of files) {
    const ext = (file.name.split(".").pop() ?? "").toLowerCase();
    if (!ALLOWED_EXT.includes(ext)) return fail(400, "Use imagens JPG, PNG ou WEBP.");
    if (file.size > MAX_FILE_BYTES) return fail(400, "Cada imagem pode ter no máximo 5 MB.");

    const path = `${crypto.randomUUID()}.${ext}`;
    const { error } = await storage.upload(path, file, { contentType: file.type || undefined });
    if (error) return fail(500, "Falha ao enviar a imagem.");
    urls.push(storage.getPublicUrl(path).data.publicUrl);
  }

  return ok({ urls });
}

// edição parcial: só muda o que vier no corpo
export async function updateProduct(
  id: number,
  input: Record<string, unknown>
): Promise<Result<{ id: number }>> {
  const current = await prisma.product.findUnique({ where: { id }, include: { media: true } });
  if (!current) return fail(404, "Produto não encontrado.");

  const data: Prisma.ProductUpdateInput = {};

  if (input.name !== undefined) {
    const name = cleanText(input.name, 120);
    if (!name) return fail(400, "Nome inválido.");
    data.name = name;
  }

  if (input.description !== undefined) {
    const description = cleanText(input.description, 5000);
    if (!description) return fail(400, "Descrição inválida.");
    data.description = description;
  }

  if (input.priceCents !== undefined) {
    const p = input.priceCents;
    if (!Number.isInteger(p) || (p as number) < 1 || (p as number) > 10_000_000) {
      return fail(400, "Preço inválido (use centavos, ex.: 2690).");
    }
    data.priceCents = p as number;
  }

  if (input.active !== undefined) {
    if (typeof input.active !== "boolean") return fail(400, "active deve ser true ou false.");
    data.active = input.active;
  }

  if (input.categoryName !== undefined) {
    const name = cleanText(input.categoryName, 60);
    data.category = name
      ? {
          connectOrCreate: {
            where: { slug: slugify(name) },
            create: { name, slug: slugify(name) },
          },
        }
      : { disconnect: true };
  }

  if (input.attributes !== undefined) {
    const a = input.attributes;
    if (typeof a !== "object" || a === null || Array.isArray(a)) {
      return fail(400, "attributes deve ser um objeto.");
    }
    const existing = (current.attributes as Record<string, unknown> | null) ?? {};
    data.attributes = sanitizeAttributes({ ...existing, ...(a as Record<string, unknown>) });
  }

  // estoque é um histórico de entradas/saídas: guardamos a diferença como um novo movimento
  let stockDelta = 0;
  if (input.stock !== undefined) {
    const s = input.stock;
    if (!Number.isInteger(s) || (s as number) < 0 || (s as number) > 100_000) {
      return fail(400, "Estoque inválido.");
    }
    const sum = await prisma.stockMovement.aggregate({
      where: { productId: id },
      _sum: { quantity: true },
    });
    stockDelta = (s as number) - (sum._sum.quantity ?? 0);
  }

  const tagSlugs = input.tagSlugs === undefined ? undefined : parseTagSlugs(input.tagSlugs);
  if (tagSlugs === null) return fail(400, "tagSlugs deve ser uma lista.");

  // imageUrls = lista COMPLETA e na ordem desejada (a primeira é a capa)
  const imageUrls = input.imageUrls === undefined ? undefined : parseImageUrls(input.imageUrls);
  if (imageUrls === null) {
    return fail(400, `imageUrls inválido: envie de 1 a ${MAX_IMAGES} URLs do nosso bucket.`);
  }

  const removed = imageUrls ? current.media.filter((m) => !imageUrls.includes(m.url)) : [];

  try {
    await prisma.$transaction(
      async (tx) => {
        if (Object.keys(data).length > 0) {
          await tx.product.update({ where: { id }, data });
        }

        if (tagSlugs) {
          await tx.productTag.deleteMany({ where: { productId: id } });
          for (const slug of tagSlugs) {
            await tx.productTag.create({
              data: {
                product: { connect: { id } },
                tag: {
                  connectOrCreate: {
                    where: { slug },
                    create: { slug, name: knownTags.get(slug)! },
                  },
                },
              },
            });
          }
        }

        if (stockDelta !== 0) {
          await tx.stockMovement.create({
            data: { productId: id, quantity: stockDelta, reason: "Ajuste manual" },
          });
        }

        if (imageUrls) {
          if (removed.length > 0) {
            await tx.productMedia.deleteMany({ where: { id: { in: removed.map((m) => m.id) } } });
          }
          for (const [position, url] of imageUrls.entries()) {
            const existing = current.media.find((m) => m.url === url);
            if (existing) {
              await tx.productMedia.update({ where: { id: existing.id }, data: { position } });
            } else {
              await tx.productMedia.create({ data: { productId: id, type: "IMAGE", url, position } });
            }
          }
        }
      },
      { timeout: 15_000 }
    );
  } catch (e) {
    console.error("updateProduct error:", e);
    return fail(500, "Não foi possível atualizar o produto.");
  }

  await removeFiles(removed.map((m) => m.url));
  revalidatePath("/", "layout");
  return ok({ id });
}

export async function deleteProduct(id: number): Promise<Result<{ id: number }>> {
  const product = await prisma.product.findUnique({ where: { id }, include: { media: true } });
  if (!product) return fail(404, "Produto não encontrado.");

  // produto vendido não pode sumir do histórico dos pedidos
  const sold = await prisma.orderItem.count({ where: { productId: id } });
  if (sold > 0) {
    return fail(409, "Este produto já foi vendido. Desative-o (active: false) em vez de apagar.");
  }

  try {
    // mídia, tags e itens de coleção são apagados em cascata; o estoque a gente apaga antes
    await prisma.$transaction([
      prisma.stockMovement.deleteMany({ where: { productId: id } }),
      prisma.product.delete({ where: { id } }),
    ]);
  } catch (e) {
    console.error("deleteProduct error:", e);
    return fail(500, "Não foi possível apagar o produto.");
  }

  await removeFiles(product.media.map((m) => m.url));
  revalidatePath("/", "layout");
  return ok({ id });
}