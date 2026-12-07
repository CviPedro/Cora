"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useAuthUser } from "@/lib/useAuthUser";
import { isAdminAction } from "@/lib/product-actions";

const AdminContext = createContext(false);

export function useIsAdmin() {
  return useContext(AdminContext);
}

export default function AdminProvider({ children }: { children: ReactNode }) {
  const user = useAuthUser();
  const userId = user?.id;
  // guarda o ID do usuário confirmado como admin (assim trocar de conta não "herda" o status)
  const [adminId, setAdminId] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    isAdminAction()
      .then((ok) => {
        if (!cancelled) setAdminId(ok ? userId : null);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [userId]);

  return (
    <AdminContext.Provider value={Boolean(userId) && adminId === userId}>
      {children}
    </AdminContext.Provider>
  );
}