"use client";

import { Logo } from "./Logo";

export function saudacao(agora: Date = new Date()): string {
  const h = Number(agora.toLocaleString("en-US", { timeZone: "America/Sao_Paulo", hour: "numeric", hour12: false })) % 24;
  return h < 5 ? "Boa madrugada" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}

export function Abertura({ saindo, pronto }: { saindo: boolean; pronto: boolean }) {
  return (
    <div className={`abertura${saindo ? " saindo" : ""}`} aria-hidden={saindo}>
      <div className="ab-brilho" />
      <div className="ab-centro">
        <Logo className="ab-logo" />
        <div className="ab-nome">Financias do Cheché</div>
        <div className="ab-oi" suppressHydrationWarning>
          {saudacao()}, Cheché
        </div>
      </div>
      <div className="ab-rodape">
        <div className="ab-barra">
          <i />
        </div>
        <div className="ab-status">{pronto ? "tudo certo" : "atualizando seus dados…"}</div>
      </div>
    </div>
  );
}
