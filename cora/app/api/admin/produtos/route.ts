import { getAdminEmail } from "@/lib/admin";
import { listProducts } from "@/lib/product-service";

export async function GET() {
  if (!(await getAdminEmail())) return Response.json({ error: "Sem permissão." }, { status: 401 });
  return Response.json(await listProducts());
}