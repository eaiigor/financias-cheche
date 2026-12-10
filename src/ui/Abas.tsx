"use client";

export type Aba = "hoje" | "gastos" | "meses";

export const TITULOS: Record<Aba, string> = { hoje: "Hoje", gastos: "Gastos", meses: "Meses" };
export const ICONES_ABA: Record<Aba, string> = { hoje: "◐", gastos: "◔", meses: "▥" };

export function Abas({ aba, onTrocar }: { aba: Aba; onTrocar: (a: Aba) => void }) {
  return (
    <nav className="abas">
      {(Object.keys(TITULOS) as Aba[]).map((a) => (
        <button key={a} className={a === aba ? "on" : ""} onClick={() => onTrocar(a)} aria-current={a === aba ? "page" : undefined}>
          {ICONES_ABA[a]} {TITULOS[a]}
        </button>
      ))}
    </nav>
  );
}
