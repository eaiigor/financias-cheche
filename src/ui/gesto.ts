import type { Aba } from "./Abas";

export const ORDEM_ABAS: Aba[] = ["hoje", "gastos", "meses"];

const FRACAO = 0.25; // arrastar 1/4 da tela troca
const PETELECO = { dx: 40, ms: 250 }; // ou um movimento curto e rápido

/** Índice da aba ao soltar o dedo (dx < 0 = arrastou para a esquerda = próxima). */
export function destinoDoArrasto(indice: number, dx: number, largura: number, ms: number, total = ORDEM_ABAS.length): number {
  const troca = Math.abs(dx) > largura * FRACAO || (Math.abs(dx) > PETELECO.dx && ms < PETELECO.ms);
  if (!troca) return indice;
  return Math.min(total - 1, Math.max(0, indice + (dx < 0 ? 1 : -1)));
}

/** Deslocamento na tela: acompanha o dedo, mas "estica" menos além da primeira e da última aba. */
export function elastico(indice: number, dx: number, total = ORDEM_ABAS.length): number {
  const alemDaPonta = (indice === 0 && dx > 0) || (indice === total - 1 && dx < 0);
  return alemDaPonta ? dx * 0.35 : dx;
}
