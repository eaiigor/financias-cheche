"use client";

import { useState } from "react";
import { lerValorSimulacao, type CompraParcelada } from "@/dominio/cartao";
import { acaoSimularAntecipacao } from "@/servidor/acoes";
import type { Painel } from "@/servidor/painel";
import { tratarErro } from "./erros";
import { brl, nomeMes } from "./formato";

export function FolhaAntecipacao({
  compras,
  jaSimuladas,
  mesAberta,
  onPainel,
  onFechar,
}: {
  compras: CompraParcelada[];
  /** Chaves das compras que já têm antecipação simulada: aparecem, mas não dá para marcar. */
  jaSimuladas: string[];
  mesAberta: string;
  onPainel: (p: Painel) => void;
  onFechar: () => void;
}) {
  const livres = compras.filter((c) => !jaSimuladas.includes(c.chave));
  const [marcadas, setMarcadas] = useState<string[]>(livres[0] ? [livres[0].chave] : []);
  const [valor, setValor] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const escolhidas = compras.filter((c) => marcadas.includes(c.chave));
  const total = escolhidas.reduce((s, c) => s + c.total, 0);
  const porMes = escolhidas.reduce((s, c) => s + c.parcela, 0);
  const meses = Math.max(0, ...escolhidas.map((c) => c.restantes));
  const comDesconto = lerValorSimulacao(valor);
  const cobrado = comDesconto > 0 ? comDesconto : total;

  function alternar(chave: string) {
    setMarcadas((m) => (m.includes(chave) ? m.filter((x) => x !== chave) : [...m, chave]));
  }

  async function salvar() {
    if (escolhidas.length === 0) {
      setErro("Escolha pelo menos uma compra");
      return;
    }
    setSalvando(true);
    setErro(null);
    try {
      onPainel(await acaoSimularAntecipacao({ chaves: marcadas, valorComDesconto: valor }));
      onFechar();
    } catch (e) {
      setErro(tratarErro(e));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <>
      <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>Simular antecipação</div>
      <div className="peq mut" style={{ marginBottom: 12 }}>
        As parcelas que faltam saem das próximas faturas e entram na de {nomeMes(mesAberta)}.
      </div>
      <div className="compras-ant">
        {compras.map((c) => {
          const ja = jaSimuladas.includes(c.chave);
          const on = marcadas.includes(c.chave);
          return (
            <button
              key={c.chave}
              className={`compra-ant${on ? " on" : ""}`}
              onClick={() => alternar(c.chave)}
              disabled={ja}
              aria-pressed={on}
            >
              <i className="marca" aria-hidden>{on || ja ? "✓" : ""}</i>
              <span>
                <b>{c.nome}</b>
                <span className="peq mut">
                  {ja ? "já está na simulação" : `faltam ${c.restantes} de ${c.parcelaTotal} × ${brl(c.parcela)}`}
                </span>
              </span>
              <b>{brl(c.total)}</b>
            </button>
          );
        })}
      </div>
      <label className="peq mut" htmlFor="a-valor">
        {escolhidas.length > 1 ? "Valor com desconto de todas juntas" : "Valor com desconto"} (opcional: o que o app do banco mostrar)
      </label>
      <input
        id="a-valor"
        inputMode="decimal"
        placeholder={total ? brl(total) : "R$ 0,00"}
        value={valor}
        onChange={(e) => setValor(e.target.value)}
      />
      <div className="sim-previa">
        {escolhidas.length > 0 ? (
          <>
            <b>
              + {brl(cobrado)} na fatura de {nomeMes(mesAberta)}
            </b>
            <br />
            <span className="mut">
              {escolhidas.length > 1
                ? `${escolhidas.length} compras · até − ${brl(porMes)} por mês nos próximos ${meses} meses`
                : meses === 1
                  ? `− ${brl(porMes)} na próxima fatura`
                  : `− ${brl(porMes)} por mês nas próximas ${meses}`}
              {comDesconto > 0 && comDesconto < total ? ` · desconto de ${brl(total - comDesconto)}` : " · sem desconto"}
            </span>
          </>
        ) : (
          <span className="mut">—</span>
        )}
      </div>
      <button className="btn pri" onClick={salvar} disabled={salvando || escolhidas.length === 0}>
        {salvando ? "Salvando…" : "Ver nas faturas"}
      </button>
      {erro && <div className="erro">{erro}</div>}
    </>
  );
}
