export { haQuanto } from "@/lib/tempo";

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const MESES_L = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

const fmt = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

/** 12345 → "R$ 123,45" */
export const brl = (c: number) => fmt.format(c / 100).replace(/ /g, " ");
/** 12345 → "R$ 123" */
export const brl0 = (c: number) => `R$ ${Math.round(c / 100).toLocaleString("pt-BR")}`;
/** "2026-12-07" → "07/12" */
export const dm = (data: string) => `${data.slice(8, 10)}/${data.slice(5, 7)}`;
/** "2026-12" → "dezembro" */
export const nomeMes = (mes: string) => MESES_L[Number(mes.slice(5, 7)) - 1];
/** "2026-12" → "dez" */
export const mesCurto = (mes: string) => MESES[Number(mes.slice(5, 7)) - 1];

const SEMANA = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
/** "2026-12-09" → "quarta-feira, 9 de dezembro" */
export function diaPorExtenso(data: string): string {
  const [a, m, d] = data.split("-").map(Number);
  const semana = SEMANA[new Date(Date.UTC(a, m - 1, d)).getUTCDay()];
  return `${semana}, ${d} de ${MESES_L[m - 1]}`;
}
