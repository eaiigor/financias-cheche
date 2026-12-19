"use client";

import { useEffect, useRef } from "react";
import { ICONES_ABA, TITULOS, type Aba } from "./Abas";
import { diaPorExtenso, haQuanto } from "./formato";
import { useMinuto, useTema } from "./ganchos";
import { ORDEM_ABAS } from "./gesto";
import { Logo } from "./Logo";
import { Bancos } from "./Bancos";
import { comandoDaTecla } from "./teclado";

const SUBTITULOS: Record<Exclude<Aba, "hoje">, string> = {
  gastos: "Para onde foi o dinheiro, mês a mês",
  meses: "Faturas que vêm por aí e o histórico",
};

/** Menu lateral do PC (some no celular). Também cuida dos atalhos 1, 2, 3 e R. */
export function Lateral({ aba, onTrocar, onAtualizar }: { aba: Aba; onTrocar: (a: Aba) => void; onAtualizar: () => void }) {
  const { escuro, alternar } = useTema();
  const acoes = useRef({ onTrocar, onAtualizar });
  acoes.current = { onTrocar, onAtualizar };

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (!matchMedia("(min-width: 1100px)").matches || document.querySelector(".folha.on")) return;
      const alvo = e.target as HTMLElement;
      const emCampo = !!alvo.closest?.("input, textarea, select, [contenteditable]");
      const c = comandoDaTecla({ key: e.key, ctrlKey: e.ctrlKey, metaKey: e.metaKey, altKey: e.altKey, emCampo });
      if (!c) return;
      e.preventDefault();
      if (c === "atualizar") acoes.current.onAtualizar();
      else acoes.current.onTrocar(c);
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, []);

  return (
    <aside className="lateral">
      <div className="lat-marca">
        <Logo />
        <div>
          <b>Financias</b>
          <span>do Cheché</span>
        </div>
      </div>
      <div className="lat-rot">Menu</div>
      <nav className="lat-nav">
        {ORDEM_ABAS.map((a, i) => (
          <button key={a} className={a === aba ? "on" : ""} onClick={() => onTrocar(a)} aria-current={a === aba ? "page" : undefined}>
            <span className="lat-ico">{ICONES_ABA[a]}</span>
            {TITULOS[a]}
            <kbd>{i + 1}</kbd>
          </button>
        ))}
      </nav>
      <div className="lat-rodape">
        <button className="lat-btn" onClick={alternar}>
          <span className="lat-ico">{escuro ? "☀" : "☾"}</span>
          {escuro === null ? "Tema" : escuro ? "Modo claro" : "Modo escuro"}
        </button>
        <div className="lat-dica">
          Atalhos: <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> trocam de tela · <kbd>R</kbd> atualiza
        </div>
      </div>
    </aside>
  );
}

/** Cabeçalho da página no PC: título, subtítulo e o botão de atualizar. */
export function Cabecalho({
  aba,
  hoje,
  atualizadoEm,
  bancos,
  linkBancos = true,
  atualizando,
  onAtualizar,
}: {
  aba: Aba;
  hoje: string;
  atualizadoEm: string | null;
  bancos: { banco: string; em: string }[];
  linkBancos?: boolean;
  atualizando: boolean;
  onAtualizar: () => void;
}) {
  useMinuto();
  return (
    <header className="cab-pc">
      <div>
        <h2>{TITULOS[aba]}</h2>
        <div className="mut">{aba === "hoje" ? diaPorExtenso(hoje) : SUBTITULOS[aba]}</div>
      </div>
      <div className="cab-acoes">
        {bancos.length > 0 ? (
          <Bancos bancos={bancos} comLink={linkBancos} />
        ) : (
          <span className="mut peq" suppressHydrationWarning>
            {atualizando ? "atualizando…" : atualizadoEm ? `atualizado ${haQuanto(atualizadoEm)}` : "ainda não sincronizado"}
          </span>
        )}
        <button className={`cab-btn${atualizando ? " girando" : ""}`} onClick={onAtualizar} disabled={atualizando}>
          <span>↻</span> Atualizar
        </button>
      </div>
    </header>
  );
}
