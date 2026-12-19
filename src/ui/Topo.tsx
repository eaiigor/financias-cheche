"use client";

import { Bancos } from "./Bancos";
import { haQuanto } from "./formato";
import { useMinuto, useTema } from "./ganchos";
import { Logo } from "./Logo";

export function Topo({
  titulo,
  atualizadoEm,
  bancos,
  linkBancos = true,
  atualizando,
  onAtualizar,
}: {
  titulo: string;
  atualizadoEm: string | null;
  bancos: { banco: string; em: string }[];
  linkBancos?: boolean;
  atualizando: boolean;
  onAtualizar: () => void;
}) {
  const { escuro, alternar } = useTema();
  useMinuto();

  return (
    <>
    <div className="topo">
      <div>
        <h1>
          <Logo />
          Financias do Cheché
        </h1>
        <div className="mut" suppressHydrationWarning>
          {titulo}
          {bancos.length > 0 && !atualizando
            ? ""
            : ` · ${atualizando ? "atualizando…" : atualizadoEm ? `atualizado ${haQuanto(atualizadoEm)}` : "ainda não sincronizado"}`}
        </div>
      </div>
      <div className="topo-botoes">
        <button className={`tema${atualizando ? " girando" : ""}`} onClick={onAtualizar} disabled={atualizando} aria-label="Atualizar agora">
          <span>↻</span>
        </button>
        <button className="tema" onClick={alternar} aria-label="Alternar modo escuro">
          {escuro === null ? "" : escuro ? "☀" : "☾"}
        </button>
      </div>
    </div>
    <Bancos bancos={bancos} comLink={linkBancos} className="bancos-cel" />
    </>
  );
}
