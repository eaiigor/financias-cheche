"use client";

import { useState } from "react";
import { CATEGORIAS, ICONES } from "@/dominio/regras";
import type { Categoria } from "@/dominio/tipos";
import { acaoSalvarMovimento } from "@/servidor/acoes";
import type { Movimento, Painel } from "@/servidor/painel";
import { tratarErro } from "./erros";
import { brl } from "./formato";

export function FolhaApelido({
  mov,
  painel,
  onPainel,
  onFechar,
}: {
  mov: Movimento;
  painel: Painel;
  onPainel: (p: Painel) => void;
  onFechar: () => void;
}) {
  const apelido = painel.apelidos.find((a) => a.chave === mov.chave);
  const [nome, setNome] = useState(apelido?.nome ?? "");
  const [categoria, setCategoria] = useState<Categoria>(mov.categoria);
  const [atipico, setAtipico] = useState(mov.foraDoComum);
  const [naoGasto, setNaoGasto] = useState(mov.naoGasto);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function salvar() {
    setSalvando(true);
    setErro(null);
    try {
      onPainel(
        await acaoSalvarMovimento({
          txId: mov.id,
          nome,
          categoria,
          marca: naoGasto ? "nao_gasto" : atipico ? "atipico" : null,
        }),
      );
      onFechar();
    } catch (e) {
      setErro(tratarErro(e));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <>
      <div className="mut peq">
        {mov.data.split("-").reverse().join("/")} · {mov.descricao.split("|").pop()}
      </div>
      <div style={{ fontSize: 26, fontWeight: 700, margin: "2px 0 14px" }}>{brl(Math.abs(mov.valor))}</div>
      <label className="peq mut" htmlFor="f-nome">
        Chamar de
      </label>
      <input id="f-nome" placeholder="Ex.: Aluguel" maxLength={30} value={nome} onChange={(e) => setNome(e.target.value)} />
      <div className="peq mut">Categoria</div>
      <div className="chips" style={{ marginTop: 6 }}>
        {CATEGORIAS.map((c) => (
          <button key={c} className={`chip${c === categoria ? " on" : ""}`} onClick={() => setCategoria(c)}>
            {ICONES[c]} {c}
          </button>
        ))}
      </div>
      <label className="troca">
        <span>
          Fora do comum <span className="mut peq">(não entra no “normal”)</span>
        </span>
        <input type="checkbox" checked={atipico} onChange={(e) => setAtipico(e.target.checked)} />
      </label>
      <label className="troca">
        <span>
          Não é gasto <span className="mut peq">(ex.: dinheiro entre contas)</span>
        </span>
        <input type="checkbox" checked={naoGasto} onChange={(e) => setNaoGasto(e.target.checked)} />
      </label>
      <button className="btn pri" onClick={salvar} disabled={salvando}>
        {salvando ? "Salvando…" : `Salvar · vale para todos de “${mov.nome}”`}
      </button>
      {erro && <div className="erro">{erro}</div>}
    </>
  );
}
