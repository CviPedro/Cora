import { getAdminEmail } from "@/lib/admin";
import { toResponse, uploadImages } from "@/lib/product-service";

export async function POST(req: Request) {
  if (!(await getAdminEmail())) return Response.json({ error: "Sem permissão." }, { status: 401 });

  const form = await req.formData();
  const files = form.getAll("files").filter((f): f is File => f instanceof File);
  return toResponse(await uploadImages(files));
}