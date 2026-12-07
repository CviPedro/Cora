import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";

// devolve o e-mail se o usuário for admin; senão null
export async function getAdminEmail(): Promise<string | null> {
  // Postman/curl mandam "Authorization: Bearer <token>"; o navegador usa o cookie
  const auth = (await headers()).get("authorization");
  const jwt = auth?.startsWith("Bearer ") ? auth.slice(7).trim() : undefined;

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims(jwt);
  const email = (data?.claims as { email?: string } | undefined)?.email?.toLowerCase();
  if (!email) return null;

  const allowed = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  return allowed.includes(email) ? email : null;
}