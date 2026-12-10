"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { destinoDoArrasto, elastico } from "./gesto";

const VAO = 32; // px entre uma aba e outra
export const LAYOUT_PC = "(min-width: 1100px)";
const DURACAO = 350;
const posicao = (i: number, dx = 0) => `translate3d(calc(${-i} * (100% + ${VAO}px) + ${dx}px), 0, 0)`;

/**
 * Abas lado a lado. O dedo arrasta a fileira inteira; ao soltar, encaixa na aba mais próxima.
 * Fora do arrasto, só a aba ativa fica visível (as outras não aumentam a altura da página).
 */
export function Carrossel({
  indice,
  onIndice,
  children,
}: {
  indice: number;
  onIndice: (i: number) => void;
  children: React.ReactNode[];
}) {
  const trilho = useRef<HTMLDivElement>(null);
  const atual = useRef(indice);
  const onIndiceRef = useRef(onIndice);
  onIndiceRef.current = onIndice;
  const fim = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Mostra as abas vizinhas na altura da tela (mesmo com a página rolada) enquanto se movem.
  function comecarMovimento() {
    const el = trilho.current!;
    clearTimeout(fim.current);
    el.classList.add("movendo");
    const y = Math.max(0, window.scrollY - el.offsetTop);
    Array.from(el.children).forEach((p, i) => {
      (p as HTMLElement).style.transform = i === atual.current ? "" : `translateY(${y}px)`;
    });
  }

  function encaixar(destino: number) {
    const el = trilho.current!;
    el.style.transition = `transform ${DURACAO}ms cubic-bezier(.2,.8,.2,1)`;
    el.style.transform = posicao(destino);
    const mudou = destino !== atual.current;
    atual.current = destino;
    if (mudou) onIndiceRef.current(destino);
    fim.current = setTimeout(() => {
      el.classList.remove("movendo");
      Array.from(el.children).forEach((p) => ((p as HTMLElement).style.transform = ""));
      if (mudou) window.scrollTo({ top: 0 });
    }, DURACAO + 30);
  }

  // Troca vinda de fora (toque na barra de abas): desliza até ela.
  useLayoutEffect(() => {
    if (indice === atual.current) return;
    comecarMovimento();
    encaixar(indice);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [indice]);

  useEffect(() => {
    const el = trilho.current!;
    let ini: { x: number; y: number; t: number; eixo: "x" | "y" | null } | null = null;

    const inicio = (e: TouchEvent) => {
      if (matchMedia(LAYOUT_PC).matches) return void (ini = null); // no PC as abas ficam lado a lado, sem arrastar
      const alvo = e.target as HTMLElement;
      if (e.touches.length !== 1 || alvo.closest(".chips, input, .modo")) return void (ini = null);
      ini = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), eixo: null };
    };
    const move = (e: TouchEvent) => {
      if (!ini) return;
      const dx = e.touches[0].clientX - ini.x;
      const dy = e.touches[0].clientY - ini.y;
      if (!ini.eixo) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        ini.eixo = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
        if (ini.eixo === "x") comecarMovimento();
      }
      if (ini.eixo !== "x") return;
      e.preventDefault(); // segura a rolagem vertical enquanto arrasta para o lado
      el.style.transition = "none";
      el.style.transform = posicao(atual.current, elastico(atual.current, dx));
    };
    const soltar = (e: TouchEvent) => {
      if (!ini || ini.eixo !== "x") return void (ini = null);
      const dx = e.changedTouches[0].clientX - ini.x;
      encaixar(destinoDoArrasto(atual.current, dx, el.clientWidth, Date.now() - ini.t));
      ini = null;
    };

    el.addEventListener("touchstart", inicio, { passive: true });
    el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", soltar);
    el.addEventListener("touchcancel", soltar);
    return () => {
      el.removeEventListener("touchstart", inicio);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", soltar);
      el.removeEventListener("touchcancel", soltar);
      clearTimeout(fim.current);
    };
  }, []);

  return (
    <div className="carrossel">
      <div ref={trilho} className="trilho" style={{ transform: posicao(atual.current), gap: VAO }}>
        {children.map((filho, i) => (
          <div key={i} className={`painel${i === indice ? " ativo" : ""}`}>
            {filho}
          </div>
        ))}
      </div>
    </div>
  );
}
