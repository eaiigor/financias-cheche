"use client";

import { useEffect, useRef, useState } from "react";
import { acaoAtualizar } from "@/servidor/acoes";
import type { Painel } from "@/servidor/painel";
import { Abas, TITULOS, type Aba } from "./Abas";
import { Abertura } from "./Abertura";
import { Gastos } from "./Gastos";
import { Hoje } from "./Hoje";
import { Meses } from "./Meses";
import { tratarErro } from "./erros";
import { Carrossel } from "./Carrossel";
import { Cabecalho, Lateral } from "./Desktop";
import { ORDEM_ABAS } from "./gesto";
import { Topo } from "./Topo";

const MIN_ABERTURA = 3000;
const MAX_ABERTURA = 6000;
const SAIDA = 650;

type Fase = "abrindo" | "saindo" | "pronto";

export function App({ painelInicial, demo = false }: { painelInicial: Painel; demo?: boolean }) {
  const [painel, setPainel] = useState(painelInicial);
  const [aba, setAba] = useState<Aba>("hoje");
  const [fase, setFase] = useState<Fase>("abrindo");
  const [atualizando, setAtualizando] = useState(false);
  const atualizandoRef = useRef(false);

  // Abertura: atualiza se a última sync tem mais de 1 h; some entre 3 s e 6 s.
  useEffect(() => {
    let vivo = true;
    const inicio = Date.now();
    const sync = acaoAtualizar({ forcar: false })
      .then((p) => vivo && setPainel(p))
      .catch(tratarErro);
    const teto = new Promise((r) => setTimeout(r, MAX_ABERTURA));
    Promise.race([sync, teto]).then(() => {
      const falta = Math.max(0, MIN_ABERTURA - (Date.now() - inicio));
      setTimeout(() => {
        if (!vivo) return;
        setFase("saindo");
        setTimeout(() => vivo && setFase("pronto"), SAIDA);
      }, falta);
    });
    return () => {
      vivo = false;
    };
  }, []);

  async function atualizarAgora() {
    if (atualizandoRef.current) return;
    atualizandoRef.current = true;
    setAtualizando(true);
    try {
      setPainel(await acaoAtualizar({ forcar: true }));
    } catch (e) {
      tratarErro(e);
    } finally {
      atualizandoRef.current = false;
      setAtualizando(false);
    }
  }

  function trocarAba(a: Aba) {
    setAba(a);
  }

  const classe = fase === "abrindo" ? "abrindo" : fase === "saindo" ? "entrando" : "";

  return (
    <div className={`app ${classe}`}>
      {fase !== "pronto" && <Abertura saindo={fase === "saindo"} pronto={fase === "saindo"} />}
      <Lateral aba={aba} onTrocar={trocarAba} onAtualizar={atualizarAgora} />
      <main>
        {demo && (
          <div className="faixa-demo">
            <b>Demonstração</b> · dados fictícios ·{" "}
            <a href="https://github.com/eaiigor/financias-cheche" target="_blank" rel="noreferrer">
              ver o código
            </a>
          </div>
        )}
        <Cabecalho aba={aba} hoje={painel.hoje} atualizadoEm={painel.atualizadoEm} bancos={painel.bancos} linkBancos={!demo} atualizando={atualizando} onAtualizar={atualizarAgora} />
        <Topo titulo={TITULOS[aba]} atualizadoEm={painel.atualizadoEm} bancos={painel.bancos} linkBancos={!demo} atualizando={atualizando} onAtualizar={atualizarAgora} />
        <Carrossel indice={ORDEM_ABAS.indexOf(aba)} onIndice={(i) => setAba(ORDEM_ABAS[i])}>
          {[
            <Hoje key="hoje" painel={painel} />,
            <Gastos key="gastos" painel={painel} onPainel={setPainel} />,
            <Meses key="meses" painel={painel} onPainel={setPainel} />,
          ]}
        </Carrossel>
      </main>
      <Abas aba={aba} onTrocar={trocarAba} />
    </div>
  );
}
