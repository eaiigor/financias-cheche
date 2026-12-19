const MESES_CURTOS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** "há 5 min", "há 3 h", "há 2 dias". */
export function haQuanto(iso: string, agora: Date = new Date()): string {
  const min = Math.max(0, Math.round((agora.getTime() - new Date(iso).getTime()) / 60_000));
  if (min < 1) return "agora há pouco";
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? "há 1 dia" : `há ${d} dias`;
}

/** "2026-12" → "dez/26" */
export function mesCurto(ref: string): string {
  const [a, m] = ref.split("-");
  return `${MESES_CURTOS[Number(m) - 1]}/${a.slice(2)}`;
}

/** "2026-11-14" → "14/11" */
export function diaMes(data: string): string {
  return `${data.slice(8, 10)}/${data.slice(5, 7)}`;
}

/** Quando algo aconteceu, no fuso de SP: "hoje, 09:05", "ontem, 21:54" ou "16/12, 12:30". */
export function quandoFoi(iso: string, agora: Date = new Date()): string {
  const f = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  });
  const p = (d: Date) => Object.fromEntries(f.formatToParts(d).map((x) => [x.type, x.value]));
  const q = p(new Date(iso));
  const dia = `${q.year}-${q.month}-${q.day}`;
  const hora = `${q.hour}:${q.minute}`;
  const h = p(agora);
  const hoje = `${h.year}-${h.month}-${h.day}`;
  const ontem = new Date(Date.UTC(Number(h.year), Number(h.month) - 1, Number(h.day) - 1)).toISOString().slice(0, 10);
  if (dia === hoje) return `hoje, ${hora}`;
  if (dia === ontem) return `ontem, ${hora}`;
  return `${q.day}/${q.month}, ${hora}`;
}

/** A Pluggy lê cada banco uma vez por dia; passou de 26 h, algo travou na conexão. */
export function emDia(iso: string, agora: Date = new Date()): boolean {
  return agora.getTime() - new Date(iso).getTime() <= 26 * 3_600_000;
}
