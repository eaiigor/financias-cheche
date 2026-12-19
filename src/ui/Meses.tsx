"use client";

import { useState } from "react";
import { parcelaSimulada } from "@/dominio/cartao";
import { acaoRemoverSimulacao } from "@/servidor/acoes";
import type { Painel } from "@/servidor/painel";
import { tratarErro } from "./erros";
import { Folha } from "./Folha";
import { FolhaSimulacao } from "./FolhaSimulacao";
import { brl, brl0, dm, mesCurto, nomeMes } from "./formato";

export function Meses({ painel, onPainel }: { painel: Painel; onPainel: (p: Painel) => void }) {
  const [folha, setFolha] = useState(false);
  const [n, setN] = useState(0);
  const { lista, tipica, ultimas } = painel.proximas;
  const atual = painel.hoje.slice(0, 7);
  const mf = Math.max(...lista.map((f) => f.total + f.simulado), 1);
  const mx = Math.max(...painel.meses.map((m) => Math.max(m.entrou, m.saiu)), 1);

  async function remover(id: number) {
    try {
      onPainel(await acaoRemoverSimulacao(id));
    } catch (e) {
      tratarErro(e);
    }
  }

  return (
    <section className="aba aba-meses">
      <div className="col-a">
      <div className="rot">Próximas faturas do cartão</div>
      <div className="card">
        <button
          className="btn-sim"
          onClick={() => {
            setN((x) => x + 1);
            setFolha(true);
          }}
        >
          ＋ Simular compra
        </button>
        {painel.simulacoes.length > 0 && (
          <div className="sims">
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
        {lista.map((f, i) => (
          <div style={{ padding: "7px 0" }} key={f.mes}>
            <div className="linha" style={{ padding: 0 }}>
              <span>
                {nomeMes(f.mes)} <span className="mut peq">· vence {dm(f.vence)}</span>
              </span>
              <b>{brl(f.total + f.simulado)}</b>
            </div>
            {(i === 0 || f.simulado > 0 || f.pago > 0) && (
              <div className="peq mut">
                {[
                  i === 0 ? "aberta" : null,
                  f.pago > 0 ? `${brl(f.pago)} já pago` : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
                {(i === 0 || f.pago > 0) && f.simulado > 0 ? " · " : ""}
                {f.simulado > 0 && <span className="sim-txt">+ {brl(f.simulado)} simulado</span>}
              </div>
            )}
            <div className="pilha">
              <i style={{ width: `${(f.total / mf) * 100}%`, opacity: i === 0 ? 1 : 0.55 }} />
              <i className="sim" style={{ width: `${(f.simulado / mf) * 100}%` }} />
            </div>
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

      <Folha aberta={folha} onFechar={() => setFolha(false)}>
        <FolhaSimulacao key={n} primeiroMes={lista[0]?.mes ?? atual} onPainel={onPainel} onFechar={() => setFolha(false)} />
      </Folha>
    </section>
  );
}
