"use client";

import { useState } from "react";
import { ICONES } from "@/dominio/regras";
import type { Painel } from "@/servidor/painel";
import { brl, brl0, dm, mesCurto, nomeMes } from "./formato";
import { Numero } from "./Numero";

type Modo = "agora" | "salario";

export function Hoje({ painel }: { painel: Painel }) {
  const [modo, setModo] = useState<Modo>("agora");
  const [troca, setTroca] = useState(0);
  const [de, setDe] = useState<number | undefined>(undefined);
  const { conta, cartao, ritmo, contasDoMes, balancete: bal, hoje } = painel;
  const mes = hoje.slice(0, 7);
  const dia = Number(hoje.slice(8, 10));
  const comSalario = modo === "salario" && bal !== null;

  function trocar(m: Modo) {
    if (m === modo) return;
    setDe(comSalario ? bal!.fica : conta.saldo);
    setModo(m);
    setTroca((n) => n + 1);
  }

  // Remonta os blocos ao trocar para a animação "troca" rodar de novo.
  const anim = (i: number) => (troca ? { className: "anim-troca", style: { animationDelay: `${i * 60}ms` } } : {});

  const escala = Math.max(ritmo.costumaMes, ritmo.gastoNormal, 1) * 1.05;
  const usoLimite = cartao.limite ? cartao.usado / cartao.limite : 0;

  return (
    <section className="aba aba-hoje">
      <div className="col-a">
      {bal && (
        <div className="modo">
          <button className={modo === "agora" ? "on" : ""} onClick={() => trocar("agora")}>
            Agora
          </button>
          <button className={modo === "salario" ? "on" : ""} onClick={() => trocar("salario")}>
            Com o salário do dia {bal.janela.split("/")[0].split("–").pop()}
          </button>
        </div>
      )}

      <div key={`h${troca}`} {...anim(0)}>
        <div className={`card heroi${comSalario ? " heroi-proj" : ""}`}>
          <div className="mut peq">{comSalario ? `Depois do salário · ${bal!.janela}` : "Na conta agora"}</div>
          <div className="gig">
            <Numero valor={comSalario ? bal!.fica : conta.saldo} de={de} />
          </div>
          <div className="pilulas">
            {comSalario ? (
              <>
                <div className="pilula">
                  <span className="mut peq">Salário</span>
                  <b>+ {brl(bal!.salario)}</b>
                </div>
                <div className="pilula">
                  <span className="mut peq">Contas</span>
                  <b>− {brl(bal!.contas.reduce((s, c) => s + c.valor, 0) + (bal!.faturaFechada?.total ?? 0))}</b>
                </div>
              </>
            ) : (
              <>
                <div className="pilula">
                  <span className="mut peq">Fatura aberta</span>
                  <b>{brl(cartao.aberta.total)}</b>
                </div>
                <div className="pilula">
                  <span className="mut peq">Limite disponível</span>
                  <b>{brl(cartao.disponivel)}</b>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {comSalario && (
        <div key={`b${troca}`} {...anim(1)}>
          <div className="rot">Balancete</div>
          <div className="card">
            <div className="linha">
              <span>Na conta hoje</span>
              <span>{brl(bal!.saldo)}</span>
            </div>
            {bal!.jaCaiu ? (
              <div className="linha">
                <span>
                  Salário <span className="selo ok">já caiu</span>
                </span>
                <span className="mut">—</span>
              </div>
            ) : (
              <div className="linha">
                <span>
                  Salário <span className="mut peq">{bal!.janela}</span>
                </span>
                <span className="ok">+ {brl(bal!.salario)}</span>
              </div>
            )}
            {bal!.contas.map((c) => (
              <div className="linha" key={c.nome}>
                <span>{c.nome}</span>
                <span className="al">− {brl(c.valor)}</span>
              </div>
            ))}
            {bal!.faturaFechada && (
              <div className="linha">
                <span>
                  Fatura {mesCurto(bal!.faturaFechada.vence.slice(0, 7))} <span className="mut peq">{dm(bal!.faturaFechada.vence)}</span>
                </span>
                <span className="al">− {brl(bal!.faturaFechada.total)}</span>
              </div>
            )}
            <div className="linha bal-total">
              <span>Fica na conta</span>
              <b>{brl(bal!.fica)}</b>
            </div>
            <div className="sep" />
            <div className="linha">
              <span>
                Fatura {mesCurto(bal!.fatura.mes)} <span className="mut peq">{dm(bal!.fatura.vence)}</span>
              </span>
              <span className="al">− {brl(bal!.fatura.total)}</span>
            </div>
            <div className="linha bal-total">
              <span>Depois da fatura</span>
              <b className={bal!.depoisDaFatura < 0 ? "al" : "ok"}>{brl(bal!.depoisDaFatura)}</b>
            </div>
          </div>
        </div>
      )}

      <div className="rot">Cartão de crédito</div>
      <div className="card">
        <div className="linha" style={{ paddingTop: 0 }}>
          <div>
            <div>Fatura de {nomeMes(cartao.aberta.mes)}</div>
            <div className="peq mut">vence {dm(cartao.aberta.vence)}</div>
          </div>
          <b style={{ fontSize: 20 }}>{brl(cartao.aberta.total)}</b>
        </div>
        <div className="linha peq">
          <span className="mut">Compras</span>
          <span>{brl(cartao.aberta.compras)}</span>
        </div>
        <div className="linha peq">
          <span className="mut">Parcelas</span>
          <span>{brl(cartao.aberta.parcelas)}</span>
        </div>
        {cartao.aberta.pago > 0 && (
          <div className="linha peq">
            <span className="mut">Já pago adiantado</span>
            <span style={{ color: "var(--ok)" }}>− {brl(cartao.aberta.pago)}</span>
          </div>
        )}
        {cartao.ultima && (
          <>
            <div className="sep" />
            <div className="linha">
              <span>Fatura de {nomeMes(cartao.ultima.vence.slice(0, 7))}</span>
              <span>
                <span className={`selo ${cartao.ultima.paga ? "ok" : "al"}`}>
                  {cartao.ultima.paga ? "✓ paga" : `vence ${dm(cartao.ultima.vence)}`}
                </span>{" "}
                <b>{brl(cartao.ultima.total)}</b>
              </span>
            </div>
          </>
        )}
        {cartao.limite > 0 && (
          <>
            <div className="sep" />
            <div className="linha peq" style={{ paddingBottom: 0 }}>
              <span className="mut">Limite usado</span>
              <span>
                {brl0(cartao.usado)} de {brl0(cartao.limite)}
              </span>
            </div>
            <div className="ritmo" style={{ margin: "8px 0 2px" }}>
              <i style={{ width: `${Math.min(100, usoLimite * 100)}%`, ...(usoLimite > 0.8 ? { background: "var(--al)" } : {}) }} />
            </div>
          </>
        )}
      </div>

      </div>
      <div className="col-b">
      <div className="rot">{nomeMes(mes)}</div>
      <div className="card">
        <div className="linha">
          <span>Entrou</span>
          <b className="ok">{brl(ritmo.entrou)}</b>
        </div>
        <div className="linha">
          <span>Saiu</span>
          <b>{brl(ritmo.saiu)}</b>
        </div>
        <div className="sep" />
        <div className="linha">
          <span className="mut">Até o dia {dia} você costuma gastar</span>
          <span className="mut">{brl(ritmo.costumaAteHoje)}</span>
        </div>
        <div className="ritmo">
          <i className={ritmo.status === "acima" ? "al" : ""} style={{ width: `${Math.min(100, (ritmo.gastoNormal / escala) * 100)}%` }} />
          <u style={{ left: `${(ritmo.costumaAteHoje / escala) * 100}%` }} />
        </div>
        <div className="linha">
          <span>
            {ritmo.status === "normal" ? (
              <span className="selo ok">Dentro do normal</span>
            ) : ritmo.status === "acima" ? (
              <span className="selo al">{brl0(ritmo.diferenca)} acima</span>
            ) : (
              <span className="selo ok">{brl0(-ritmo.diferenca)} abaixo</span>
            )}
          </span>
        </div>
        <div className="peq mut" style={{ marginTop: 4 }}>
          Num mês inteiro, você costuma gastar
        </div>
        <b style={{ fontSize: 18 }}>{brl0(ritmo.costumaMes)}</b>
      </div>

      {contasDoMes.linhas.length > 0 && (
        <>
          <div className="rot">Contas do mês</div>
          <div className="card">
            {contasDoMes.linhas.map((l) => (
              <div className="conta" key={l.nome}>
                <div className={`ico${l.status === "pago" ? "" : " pend"}`}>{l.status === "pago" ? "✓" : ICONES[l.categoria] ?? "·"}</div>
                <div className="meio">
                  <div>{l.nome}</div>
                  <div>{l.status === "pago" ? dm(l.data!) : l.status === "parcial" ? `${l.n} de ${l.nAnterior}` : "pendente"}</div>
                </div>
                <b className={l.status === "pago" ? "" : "mut"}>{brl(l.status === "pendente" ? l.valorAnterior : l.valor)}</b>
              </div>
            ))}
            {contasDoMes.faltaPagar > 0 && (
              <div className="linha bal-total">
                <span>Falta pagar</span>
                <b>{brl(contasDoMes.faltaPagar)}</b>
              </div>
            )}
          </div>
        </>
      )}
      </div>
    </section>
  );
}
