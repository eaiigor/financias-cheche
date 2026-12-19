"use client";

import { emDia, quandoFoi } from "@/lib/tempo";

/**
 * Quando a Pluggy buscou os dados em cada banco. O "Atualizar" só copia o que ela já tem,
 * então é esta data que diz se os valores estão em dia.
 */
export function Bancos({ bancos, className = "" }: { bancos: { banco: string; em: string }[]; className?: string }) {
  if (bancos.length === 0) return null;
  return (
    <div className={`bancos ${className}`} suppressHydrationWarning>
      {bancos.map((b) => {
        const ok = emDia(b.em);
        return (
          <span
            key={b.banco}
            className={`banco${ok ? "" : " velho"}`}
            title={ok ? "Quando a Pluggy leu este banco pela última vez" : "A Pluggy não lê este banco há mais de um dia. Atualize pelo MeuPluggy."}
          >
            <i aria-hidden />
            <b>{b.banco}</b>
            {quandoFoi(b.em)}
          </span>
        );
      })}
    </div>
  );
}
