import { createClient } from "@supabase/supabase-js";

// usa a chave secreta: ignora as regras do banco, por isso NUNCA importar em componente "use client"
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
}