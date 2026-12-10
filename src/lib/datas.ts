// Datas como string "YYYY-MM-DD"; meses de referência como "YYYY-MM".

const DIA_MS = 86_400_000;

function partes(d: string): [number, number, number] {
  const [a, m, dia] = d.split("-").map(Number);
  return [a, m, dia];
}

function formatar(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

function paraMs(d: string): number {
  const [a, m, dia] = partes(d);
  return Date.UTC(a, m - 1, dia);
}

export function hojeSP(agora: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(agora);
}

export function somarDias(d: string, n: number): string {
  return formatar(paraMs(d) + n * DIA_MS);
}

export function diasEntre(a: string, b: string): number {
  return Math.round((paraMs(b) - paraMs(a)) / DIA_MS);
}

export function ultimoDia(ano: number, mes: number): number {
  return new Date(Date.UTC(ano, mes, 0)).getUTCDate();
}

export function dataNoMes(ano: number, mes: number, dia: number): string {
  return formatar(Date.UTC(ano, mes - 1, Math.min(dia, ultimoDia(ano, mes))));
}

export function mesRef(d: string): string {
  return d.slice(0, 7);
}

export function somarMeses(ref: string, n: number): string {
  const [a, m] = ref.split("-").map(Number);
  const total = a * 12 + (m - 1) + n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}

export function anoMes(ref: string): [number, number] {
  const [a, m] = ref.split("-").map(Number);
  return [a, m];
}

export function diaDoMes(d: string): number {
  return partes(d)[2];
}
