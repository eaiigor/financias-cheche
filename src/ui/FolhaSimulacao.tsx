"use client";

import { useState } from "react";
import { lerValorSimulacao, parcelaSimulada } from "@/dominio/cartao";
import { somarMeses } from "@/lib/datas";
import { acaoCriarSimulacao } from "@/servidor/acoes";
import type { Painel } from "@/servidor/painel";
import { tratarErro } from "./erros";
import { brl, mesCurto } from "./formato";

const PARCELAS = [1, 2, 3, 4, 5, 6, 8, 10, 12];

export function FolhaSimulacao({
  primeiroMes,
  onPainel,
  onFechar,
}: {
  primeiroMes: string;
  onPainel: (p: Painel) => void;
  onFechar: () => void;
}) {
  const [nome, setNome] = useState("");
  const [valor, setValor] = useState("");
  const [parcelas, setParcelas] = useState(6);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const total = lerValorSimulacao(valor);
  const sim = { id: 0, nome, total, parcelas };

  async function salvar() {
    if (!total) {
      setErro("Digite o valor da compra");
      return;
    }
    setSalvando(true);
    setErro(null);
    try {
      onPainel(await acaoCriarSimulacao({ nome, valor, parcelas }));
      onFechar();
    } catch (e) {
      setErro(tratarErro(e));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <>
      <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 12 }}>Simular compra no cartão</div>
      <label className="peq mut" htmlFor="s-nome">
        O que é
      </label>
      <input id="s-nome" placeholder="Ex.: Shopee" maxLength={30} value={nome} onChange={(e) => setNome(e.target.value)} />
      <label className="peq mut" htmlFor="s-valor">
        Valor total
      </label>
      <input id="s-valor" inputMode="decimal" placeholder="R$ 0,00" value={valor} onChange={(e) => setValor(e.target.value)} />
      <div className="peq mut">Em quantas vezes</div>
      <div className="chips" style={{ marginTop: 6 }}>
        {PARCELAS.map((k) => (
          <button key={k} className={`chip${k === parcelas ? " on" : ""}`} onClick={() => setParcelas(k)}>
            {k}×
          </button>
        ))}
      </div>
      <div className="sim-previa">
        {total ? (
          <>
            <b>
              {parcelas}× de {brl(parcelaSimulada(sim, 0))}
            </b>
            <br />
            <span className="mut">
              {parcelas > 1 ? `${mesCurto(primeiroMes)} → ${mesCurto(somarMeses(primeiroMes, parcelas - 1))}` : mesCurto(primeiroMes)}
            </span>
          </>
        ) : (
          <span className="mut">—</span>
        )}
      </div>
      <button className="btn pri" onClick={salvar} disabled={salvando}>
        {salvando ? "Salvando…" : "Ver nas faturas"}
      </button>
      {erro && <div className="erro">{erro}</div>}
    </>
  );
}
