"use client";

import { useEffect, useRef, useState } from "react";
import { brl, brl0 } from "./formato";

/** Valor em reais que "corre" do que está na tela (ou de `de`, ao montar) até o novo (700 ms, ease-out cúbico). */
export function Numero({ valor, de, inteiro = false }: { valor: number; de?: number; inteiro?: boolean }) {
  const [mostrado, setMostrado] = useState(de ?? valor);
  const naTela = useRef(de ?? valor);

  useEffect(() => {
    const inicio = naTela.current;
    if (inicio === valor) return;
    const t0 = performance.now();
    let quadro = 0;
    const passo = (t: number) => {
      const p = Math.min(1, (t - t0) / 700);
      const e = 1 - Math.pow(1 - p, 3);
      naTela.current = Math.round(inicio + (valor - inicio) * e);
      setMostrado(naTela.current);
      if (p < 1) quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [valor]);

  return <>{inteiro ? brl0(mostrado) : brl(mostrado)}</>;
}
