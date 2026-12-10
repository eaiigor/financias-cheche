"use client";

import { useEffect, useState } from "react";

const ehEscuro = () => {
  const t = document.documentElement.dataset.tema;
  return t ? t === "escuro" : matchMedia("(prefers-color-scheme: dark)").matches;
};

/** Tema claro/escuro, sincronizado entre os botões do celular e do PC. */
export function useTema() {
  const [escuro, setEscuro] = useState<boolean | null>(null);
  useEffect(() => {
    setEscuro(ehEscuro());
    const ouvir = () => setEscuro(ehEscuro());
    window.addEventListener("tema", ouvir);
    return () => window.removeEventListener("tema", ouvir);
  }, []);
  function alternar() {
    const novo = ehEscuro() ? "claro" : "escuro";
    document.documentElement.dataset.tema = novo;
    try {
      localStorage.setItem("tema", novo);
    } catch {}
    window.dispatchEvent(new Event("tema"));
  }
  return { escuro, alternar };
}

/** Redesenha a cada minuto (mantém o "atualizado há X" em dia). */
export function useMinuto() {
  const [, setTique] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTique((n) => n + 1), 60_000);
    return () => clearInterval(id);
  }, []);
}
