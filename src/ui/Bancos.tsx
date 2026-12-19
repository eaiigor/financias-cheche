"use client";

import { emDia, quandoFoi } from "@/lib/tempo";

/** Onde se pede para a Pluggy ler o banco de novo (o app não consegue pedir sozinho). */
const PASSPORT = "https://passport.pluggy.ai/connections";

/**
 * Quando a Pluggy buscou os dados em cada banco. O "Atualizar" só copia o que ela já tem,
 * então é esta data que diz se os valores estão em dia.
 */
export function Bancos({
  bancos,
  comLink = true,
  className = "",
}: {
  bancos: { banco: string; em: string }[];
  comLink?: boolean;
  className?: string;
}) {
  if (bancos.length === 0) return null;
  return (
    <div className={`bancos ${className}`} suppressHydrationWarning>
      {bancos.map((b) => {
        const ok = emDia(b.em);
        const dica = ok
          ? "Quando a Pluggy leu este banco pela última vez"
          : "A Pluggy não lê este banco há mais de um dia";
        const conteudo = (
          <>
            <i aria-hidden />
            <b>{b.banco}</b>
            {quandoFoi(b.em)}
          </>
        );
        return comLink ? (
          <a
            key={b.banco}
            className={`banco${ok ? "" : " velho"}`}
            href={PASSPORT}
            target="_blank"
            rel="noreferrer"
            title={`${dica}. Clique para atualizar no Pluggy Passport.`}
          >
            {conteudo}
          </a>
        ) : (
          <span key={b.banco} className={`banco${ok ? "" : " velho"}`} title={dica}>
            {conteudo}
          </span>
        );
      })}
    </div>
  );
}
