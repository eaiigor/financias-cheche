/** Marca: um "C" cortado por um traço, como o ¢, dentro de um anel de moeda. */
function marca() {
  // Lista de elementos, sem componente nem Fragment: o gerador do ícone (Satori) só aceita SVG puro.
  return [
    <circle key="anel" cx="32" cy="32" r="23" stroke="#fff" strokeOpacity="0.22" strokeWidth="1.6" fill="none" />,
    <path key="c" d="M42.6 21.4 A15 15 0 1 0 42.6 42.6" stroke="#fff" strokeWidth="6.2" strokeLinecap="round" fill="none" />,
    <path key="traco" d="M32 11.5 V52.5" stroke="#ffc27a" strokeWidth="3.4" strokeLinecap="round" fill="none" />,
  ];
}

export function MarcaSvg({ tamanho }: { tamanho: number | string }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 64 64" aria-hidden="true">
      {marca()}
    </svg>
  );
}

/** Ícone completo (fundo roxo com brilho laranja + marca), para a Tela de Início e o manifesto. */
export function IconeSvg({ tamanho }: { tamanho: number }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 64 64">
      <defs>
        <linearGradient id="fundo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4d0c9c" />
          <stop offset="1" stopColor="#8b2cf0" />
        </linearGradient>
        <radialGradient id="brilho" cx="64" cy="0" r="46" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ff8a1f" stopOpacity="0.95" />
          <stop offset="1" stopColor="#ff8a1f" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="64" height="64" fill="url(#fundo)" />
      <rect width="64" height="64" fill="url(#brilho)" />
      <g transform="translate(32 32) scale(0.66) translate(-32 -32)">
        {marca()}
      </g>
    </svg>
  );
}

export function Logo({ className = "logo" }: { className?: string }) {
  return (
    <span className={className} role="img" aria-label="Financias do Cheché">
      <MarcaSvg tamanho="100%" />
    </span>
  );
}
