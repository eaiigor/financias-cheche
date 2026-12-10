import type { Aba } from "./Abas";

export type Comando = Aba | "atualizar";

const TECLAS: Record<string, Comando> = { "1": "hoje", "2": "gastos", "3": "meses", r: "atualizar" };

/** Atalhos do PC. Não age enquanto se digita nem quando há Ctrl/Cmd/Alt (atalhos do navegador). */
export function comandoDaTecla(e: { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean; emCampo: boolean }): Comando | null {
  if (e.emCampo || e.ctrlKey || e.metaKey || e.altKey) return null;
  return TECLAS[e.key.toLowerCase()] ?? null;
}
