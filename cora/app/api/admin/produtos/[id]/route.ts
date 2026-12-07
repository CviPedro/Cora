import { getAdminEmail } from "@/lib/admin";
import {
  deleteProduct,
  getProductDetail,
  toResponse,
  updateProduct,
} from "@/lib/product-service";

type Ctx = { params: Promise<{ id: string }> };

const unauthorized = () => Response.json({ error: "Sem permissão." }, { status: 401 });
const badId = () => Response.json({ error: "ID inválido." }, { status: 400 });

async function parseId(ctx: Ctx) {
  const n = Number((await ctx.params).id);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export async function GET(_req: Request, ctx: Ctx) {
  if (!(await getAdminEmail())) return unauthorized();
  const id = await parseId(ctx);
  if (!id) return badId();
  return toResponse(await getProductDetail(id));
}

export async function PATCH(req: Request, ctx: Ctx) {
  if (!(await getAdminEmail())) return unauthorized();
  const id = await parseId(ctx);
  if (!id) return badId();

  const body = await req.json().catch(() => null);
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return Response.json({ error: "Envie um JSON no corpo." }, { status: 400 });
  }
  return toResponse(await updateProduct(id, body as Record<string, unknown>));
}

export async function DELETE(_req: Request, ctx: Ctx) {
  if (!(await getAdminEmail())) return unauthorized();
  const id = await parseId(ctx);
  if (!id) return badId();
  return toResponse(await deleteProduct(id));
}