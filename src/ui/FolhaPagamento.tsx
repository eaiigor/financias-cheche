"use client";

import { useState } from "react";
import { lerValorSimulacao } from "@/dominio/cartao";
import { acaoSimularPagamentoFatura } from "@/servidor/acoes";
import type { Painel } from "@/servidor/painel";
import { tratarErro } from "./erros";
import { brl, nomeMes } from "./formato";

/** Simula pagar agora, com o saldo da conta, a fatura aberta (inteira ou um valor escolhido). */
export function FolhaPagamento({
  mes,
  fatura,
  saldo,
  onPainel,
  onFechar,
}: {
  mes: string;
  /** Total da aberta como aparece na tela, sem pagamento simulado (já com compras e antecipações simuladas). */
  fatura: number;
  /** Saldo da conta agora. */
  saldo: number;
  onPainel: (p: Painel) => void;
  onFechar: () => void;
}) {
  const [valor, setValor] = useState(brl(fatura).replace(/R\$\s*/, ""));
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const pago = lerValorSimulacao(valor);
  const passou = pago > fatura;
  const depois = saldo - pago;

  async function salvar() {
    setSalvando(true);
    setErro(null);
    try {
      onPainel(await acaoSimularPagamentoFatura({ valor }));
      onFechar();
    } catch (e) {
      setErro(tratarErro(e));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <>
      <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>Simular pagamento</div>
      <div className="peq mut" style={{ marginBottom: 12 }}>
        Quanto sobra na conta se você pagar agora a fatura de {nomeMes(mes)} ({brl(fatura)}).
      </div>
      <label className="peq mut" htmlFor="p-valor">
        Valor a pagar
      </label>
      <input id="p-valor" inputMode="decimal" placeholder={brl(fatura)} value={valor} onChange={(e) => setValor(e.target.value)} />
      <div className="sim-previa">
        {pago > 0 && !passou ? (
          <>
            <b>
              Saldo da conta: {brl(saldo)} → <span className={depois < 0 ? "al" : undefined}>{brl(depois)}</span>
            </b>
            <br />
            <span className="mut">
              {pago === fatura ? `Fatura de ${nomeMes(mes)} paga inteira` : `Fatura de ${nomeMes(mes)} fica em ${brl(fatura - pago)}`}
            </span>
            {depois < 0 && <div className="erro">O saldo não cobre</div>}
          </>
        ) : passou ? (
          <span className="erro" style={{ margin: 0 }}>
            Passa do total da fatura ({brl(fatura)})
          </span>
        ) : (
          <span className="mut">—</span>
        )}
      </div>
      <button className="btn pri" onClick={salvar} disabled={salvando || pago <= 0 || passou}>
        {salvando ? "Salvando…" : "Ver nas faturas"}
      </button>
      {erro && <div className="erro">{erro}</div>}
    </>
  );
}
