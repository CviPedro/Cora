"use client";

import { openAuth } from "@/lib/ui";

export default function LoginPrompt() {
  return (
    <div className="py-10 text-center">
      <h1 className="text-2xl font-bold text-vinho">Minhas coleções</h1>
      <p className="mt-2 text-sm">Entre na sua conta para criar e ver suas coleções.</p>
      <button
        type="button"
        onClick={() => openAuth("login")}
        className="mt-4 rounded-full bg-vinho px-6 py-2 text-sm font-semibold text-linho"
      >
        Entrar
      </button>
    </div>
  );
}