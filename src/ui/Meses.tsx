"use client";

import { useState } from "react";
import { parcelaSimulada } from "@/dominio/cartao";
import { acaoRemoverAntecipacao, acaoRemoverPagamentoFatura, acaoRemoverSimulacao } from "@/servidor/acoes";
import type { Painel } from "@/servidor/painel";
import { tratarErro } from "./erros";
import { Folha } from "./Folha";
import { FolhaAntecipacao } from "./FolhaAntecipacao";
import { FolhaPagamento } from "./FolhaPagamento";
import { FolhaSimulacao } from "./FolhaSimulacao";
import { brl, brl0, dm, mesCurto, nomeMes } from "./formato";

export function Meses({ painel, onPainel }: { painel: Painel; onPainel: (p: Painel) => void }) {
  const [folha, setFolha] = useState<"compra" | "antecipacao" | "pagamento" | null>(null);
  const [n, setN] = useState(0);
  const { lista, tipica, ultimas } = painel.proximas;
  const atual = painel.hoje.slice(0, 7);
  const mf = Math.max(...lista.map((f) => f.total + f.simulado + Math.max(0, f.antecipacao)), 1);
  const tudoSimulado = painel.compras.every((c) => painel.antecipacoes.some((a) => a.chave === c.chave));
  const mx = Math.max(...painel.meses.map((m) => Math.max(m.entrou, m.saiu)), 1);

  async function remover(id: number) {
    try {
      onPainel(await acaoRemoverSimulacao(id));
    } catch (e) {
      tratarErro(e);
    }
  }

  async function removerPagamento() {
    try {
      onPainel(await acaoRemoverPagamentoFatura());
    } catch (e) {
      tratarErro(e);
    }
  }

  async function removerAntecipacao(chave: string) {
    try {
      onPainel(await acaoRemoverAntecipacao(chave));
    } catch (e) {
      tratarErro(e);
    }
  }

  function abrir(qual: "compra" | "antecipacao" | "pagamento") {
    setN((x) => x + 1);
    setFolha(qual);
  }

  return (
    <section className="aba aba-meses">
      <div className="col-a">
      <div className="rot">Próximas faturas do cartão</div>
      <div className="card">
        <div className="botoes-sim">
          <button className="btn-sim" onClick={() => abrir("compra")}>
            ＋ Simular compra
          </button>
          {painel.compras.length > 0 && (
            <button
              className="btn-sim ant"
              onClick={() => abrir("antecipacao")}
              disabled={tudoSimulado}
              title={tudoSimulado ? "Todas as compras parceladas já estão na simulação" : undefined}
            >
              ⇤ Simular antecipação
            </button>
          )}
        </div>
        {(painel.simulacoes.length > 0 || painel.antecipacoes.length > 0 || painel.pagamentoFatura !== null) && (
          <div className="sims">
            {painel.pagamentoFatura !== null && lista[0] && (
              <span className="sim-chip mes">
                <i />
                Pagar {nomeMes(lista[0].mes)} · {brl(painel.pagamentoFatura)}
                <button onClick={removerPagamento} aria-label="Remover pagamento simulado">
                  ✕
                </button>
              </span>
            )}
            {painel.antecipacoes.map((a) => (
              <span className="sim-chip ant" key={a.chave}>
                <i />
                Antecipar {a.nome} · {brl(a.valor)}
                <button onClick={() => removerAntecipacao(a.chave)} aria-label={`Remover antecipação de ${a.nome}`}>
                  ✕
                </button>
              </span>
            ))}
            {painel.simulacoes.map((s) => (
              <span className="sim-chip" key={s.id}>
                <i />
                {s.nome} · {s.parcelas}× {brl(parcelaSimulada(s, 0))}
                <button onClick={() => remover(s.id)} aria-label={`Remover ${s.nome}`}>
                  ✕
                </button>
              </span>
            ))}
          </div>
        )}
        {painel.saldoDepois !== null && (
          <div className="linha saldo-sim">
            <span className="mut">Saldo da conta</span>
            <span>
              {brl(painel.conta.saldo)} → <b className={painel.saldoDepois < 0 ? "al" : undefined}>{brl(painel.saldoDepois)}</b>
            </span>
          </div>
        )}
        {lista.map((f, i) => (
          <div style={{ padding: "7px 0" }} key={f.mes}>
            <div className="linha" style={{ padding: 0 }}>
              <span>
                {nomeMes(f.mes)} <span className="mut peq">· vence {dm(f.vence)}</span>
              </span>
              <b>{brl(f.total + f.simulado + f.antecipacao - f.pagoAgora)}</b>
            </div>
            {(i === 0 || f.simulado > 0 || f.pago > 0 || f.antecipacao !== 0) && (
              <div className="peq mut">
                <span>
                {[
                  i === 0 ? "aberta" : null,
                  f.pago > 0 ? `${brl(f.pago)} já pago` : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
                {(i === 0 || f.pago > 0) && f.simulado > 0 ? " · " : ""}
                {f.simulado > 0 && <span className="sim-txt">+ {brl(f.simulado)} simulado</span>}
                {f.antecipacao !== 0 && (
                  <>
                    {i === 0 || f.pago > 0 || f.simulado > 0 ? " · " : ""}
                    <span className="ant-txt">
                      {f.antecipacao > 0 ? `+ ${brl(f.antecipacao)} antecipação` : `− ${brl(-f.antecipacao)} antecipado`}
                    </span>
                  </>
                )}
                {f.pagoAgora > 0 && (
                  <>
                    {" · "}
                    <span className="mes-txt">− {brl(f.pagoAgora)} pago agora (simulado)</span>
                  </>
                )}
                </span>
              </div>
            )}
            <div className="pilha">
              <i style={{ width: `${(Math.max(0, f.total - f.pagoAgora + Math.min(0, f.antecipacao)) / mf) * 100}%`, opacity: i === 0 ? 1 : 0.55 }} />
              <i className="sim" style={{ width: `${(f.simulado / mf) * 100}%` }} />
              <i className="ant" style={{ width: `${(Math.max(0, f.antecipacao) / mf) * 100}%` }} />
            </div>
            {i === 0 && f.total + f.simulado + f.antecipacao > 0 && (
              <button className="btn-pagar" onClick={() => abrir("pagamento")}>
                ⇢ Simular pagamento de {nomeMes(f.mes)}
              </button>
            )}
            {f.acimaDoNormal && (
              <div style={{ marginTop: 6 }}>
                <span className="selo al">acima do normal ({brl0(tipica)})</span>
              </div>
            )}
          </div>
        ))}
        {ultimas.length > 0 && (
          <>
            <div className="sep" />
            <div className="linha peq" style={{ padding: 0 }}>
              <span className="mut">Últimas faturas</span>
              <span>{ultimas.map((u) => `${mesCurto(u.vence.slice(0, 7))} ${brl0(u.total)}`).join(" · ")}</span>
            </div>
          </>
        )}
      </div>

      </div>
      <div className="col-b">
      <div className="rot">Entrou × saiu</div>
      <div className="card">
        <div className="linha" style={{ paddingTop: 0 }}>
          <span />
          <div className="leg">
            <span>
              <i style={{ background: "var(--lj)" }} />
              entrou
            </span>
            <span>
              <i style={{ background: "var(--ac)" }} />
              saiu
            </span>
          </div>
        </div>
        <div className="graf">
          {painel.meses.map((m) => (
            <div key={m.mes}>
              <div className="par">
                <b className="e" style={{ height: `${(m.entrou / mx) * 100}%` }} />
                <b style={{ height: `${(m.saiu / mx) * 100}%` }} />
              </div>
              <small>{mesCurto(m.mes)}</small>
            </div>
          ))}
        </div>
      </div>
      <div className="card">
        {[...painel.meses].reverse().map((m) => (
          <div className="linha" key={m.mes}>
            <span>
              {nomeMes(m.mes)}
              {m.mes === atual && <span className="mut peq"> (até agora)</span>}
            </span>
            <span>
              <span className="ok peq">+{brl0(m.entrou)}</span> &nbsp; −{brl0(m.saiu)}
            </span>
          </div>
        ))}
      </div>
      </div>

      <Folha aberta={folha !== null} onFechar={() => setFolha(null)}>
        {folha === "pagamento" && lista[0] ? (
          <FolhaPagamento
            key={n}
            mes={lista[0].mes}
            fatura={lista[0].total + lista[0].simulado + lista[0].antecipacao}
            saldo={painel.conta.saldo}
            onPainel={onPainel}
            onFechar={() => setFolha(null)}
          />
        ) : folha === "antecipacao" ? (
          <FolhaAntecipacao key={n} compras={painel.compras} jaSimuladas={painel.antecipacoes.map((a) => a.chave)} mesAberta={lista[0]?.mes ?? atual} onPainel={onPainel} onFechar={() => setFolha(null)} />
        ) : (
          <FolhaSimulacao key={n} primeiroMes={lista[0]?.mes ?? atual} onPainel={onPainel} onFechar={() => setFolha(null)} />
        )}
      </Folha>
    </section>
  );
}
