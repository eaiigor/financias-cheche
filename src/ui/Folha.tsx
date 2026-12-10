"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

/** Fundo escurecido + painel que sobe de baixo (no <body>, fora de qualquer transform). Fecha ao tocar fora ou com Esc. */
export function Folha({ aberta, onFechar, children }: { aberta: boolean; onFechar: () => void; children: React.ReactNode }) {
  const [montado, setMontado] = useState(false);
  useEffect(() => setMontado(true), []);

  useEffect(() => {
    if (!aberta) return;
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && onFechar();
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [aberta, onFechar]);

  if (!montado) return null;
  return createPortal(
    <>
      <div className={`fundo${aberta ? " on" : ""}`} onClick={onFechar} />
      <div className={`folha${aberta ? " on" : ""}`} role="dialog" aria-modal="true" aria-hidden={!aberta}>
        <div className="puxa" />
        {children}
      </div>
    </>,
    document.body,
  );
}
