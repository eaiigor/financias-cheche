"use client";

import { useState } from "react";
import { ICONES } from "@/dominio/regras";
import type { Categoria } from "@/dominio/tipos";
import type { Movimento, Painel } from "@/servidor/painel";
import { Folha } from "./Folha";
import { FolhaApelido } from "./FolhaApelido";
import { brl, dm, mesCurto } from "./formato";

export function Gastos({ painel, onPainel }: { painel: Painel; onPainel: (p: Painel) => void }) {
  const meses = Object.keys(painel.gastos);
  const atual = painel.hoje.slice(0, 7);
  const [mes, setMes] = useState(atual);
  const [cat, setCat] = useState<Categoria | null>(null);
  const [aberto, setAberto] = useState<Movimento | null>(null);
  const [folhaAberta, setFolhaAberta] = useState(false);
  const [busca, setBusca] = useState("");

  const g = painel.gastos[mes] ?? { total: 0, categorias: [], movimentos: [] };
  const max = g.categorias[0]?.valor || 1;
  const termo = busca.trim().toLowerCase();
  const lista = (cat ? g.movimentos.filter((m) => !m.naoGasto && m.categoria === cat) : g.movimentos).filter(
    (m) => !termo || m.nome.toLowerCase().includes(termo),
  );

  function abrir(m: Movimento) {
    setAberto(m);
    setFolhaAberta(true);
  }

  return (
    <section className="aba aba-gastos">
      <div className="col-a">
      <div className="chips">
        {meses.map((m) => (
          <button
            key={m}
            className={`chip${m === mes ? " on" : ""}`}
            onClick={() => {
              setMes(m);
              setCat(null);
            }}
          >
            {m === atual ? "Este mês" : mesCurto(m)}
          </button>
        ))}
      </div>
      <div className="card">
        <div className="linha" style={{ paddingTop: 0 }}>
          <span className="mut peq">Total gasto</span>
          <b style={{ fontSize: 20 }}>{brl(g.total)}</b>
        </div>
        {g.categorias.map(({ categoria: c, valor }) => (
          <div className="cat" key={c} onClick={() => setCat(cat === c ? null : c)} role="button">
            <div className="linha" style={{ padding: 0 }}>
              <span>
                {ICONES[c]}&nbsp; {c}
                {cat === c ? " ✕" : ""}
              </span>
              <span>{brl(valor)}</span>
            </div>
            <div className="barra">
              <i style={{ width: `${(valor / max) * 100}%`, opacity: cat && cat !== c ? 0.3 : 1 }} />
            </div>
          </div>
        ))}
        {g.categorias.length === 0 && <div className="vazio">Nenhum gasto neste mês</div>}
      </div>

      </div>
      <div className="col-b">
      <div className="rot rot-busca">
        <span>
          {cat ?? "Movimentações"} <span className="so-pc conta-n">{lista.length}</span>
        </span>
        <input className="busca so-pc" type="search" placeholder="Buscar…" value={busca} onChange={(e) => setBusca(e.target.value)} />
      </div>
      <div className="card tabela">
        <div className="tx-cab so-pc">
          <span />
          <span>Descrição</span>
          <span>Categoria</span>
          <span>Data</span>
          <span>Valor</span>
        </div>
        {lista.map((m) => (
          <div className="tx" key={m.id} onClick={() => abrir(m)} role="button">
            <div className={`ico${m.naoGasto ? " pend" : ""}`}>{ICONES[m.categoria] ?? "·"}</div>
            <div className="meio">
              <div className="nome">
                {m.nome}
                {m.parcela && <span className="parc so-pc">{m.parcela}</span>}
                {m.foraDoComum && !m.naoGasto && <span className="tag">fora do comum</span>}
              </div>
              <div className="sub">
                {dm(m.data)} · {m.naoGasto ? "não é gasto" : m.categoria}
                {m.parcela ? ` · ${m.parcela}` : ""}
              </div>
            </div>
            <div className="c-cat so-pc">{m.naoGasto ? "não é gasto" : m.categoria}</div>
            <div className="c-data so-pc">{dm(m.data)}</div>
            <div className={`val${m.naoGasto ? " mut" : ""}`}>−{brl(m.valor)}</div>
          </div>
        ))}
        {lista.length === 0 && <div className="vazio">Nada por aqui</div>}
      </div>
      </div>

      <Folha aberta={folhaAberta} onFechar={() => setFolhaAberta(false)}>
        {aberto && (
          <FolhaApelido
            key={aberto.id + String(folhaAberta)}
            mov={aberto}
            painel={painel}
            onPainel={onPainel}
            onFechar={() => setFolhaAberta(false)}
          />
        )}
      </Folha>
    </section>
  );
}
