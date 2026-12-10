import type { Apelido, Categoria, Marca, TxRow } from "./tipos";

export const CATEGORIAS: Categoria[] = [
  "Moradia",
  "Contas da casa",
  "Mercado",
  "Comer fora",
  "Delivery",
  "Transporte",
  "Saúde",
  "Compras",
  "Casa",
  "Assinaturas",
  "Lazer",
  "Pix e transferências",
  "Doações",
  "Taxas",
  "Outros",
];

export const ICONES: Record<Categoria, string> = {
  Moradia: "⌂",
  "Contas da casa": "⚡",
  Mercado: "🛒",
  "Comer fora": "🍽",
  Delivery: "🛵",
  Transporte: "🚌",
  Saúde: "✚",
  Compras: "🛍",
  Casa: "🪑",
  Assinaturas: "↻",
  Lazer: "✦",
  "Pix e transferências": "⇄",
  Doações: "♡",
  Taxas: "%",
  Outros: "·",
};

export const MAPA_PLUGGY: Record<string, Categoria> = {
  Shopping: "Compras",
  "Online shopping": "Compras",
  Electronics: "Compras",
  Clothing: "Compras",
  Bookstore: "Compras",
  Groceries: "Mercado",
  Supermarket: "Mercado",
  "Eating out": "Comer fora",
  Restaurants: "Comer fora",
  "Food delivery": "Delivery",
  Transfers: "Pix e transferências",
  "Transfer - PIX": "Pix e transferências",
  Services: "Outros",
  Water: "Contas da casa",
  Electricity: "Contas da casa",
  Gas: "Contas da casa",
  Telecommunications: "Contas da casa",
  Mobile: "Contas da casa",
  Internet: "Assinaturas",
  TV: "Assinaturas",
  "Digital services": "Assinaturas",
  Houseware: "Casa",
  Donations: "Doações",
  "Tax on financial operations": "Taxas",
  Transport: "Transporte",
  "Public transportation": "Transporte",
  Taxi: "Transporte",
  "Taxi and ride-hailing": "Transporte",
  Parking: "Transporte",
  Pharmacy: "Saúde",
  Health: "Saúde",
  Rent: "Moradia",
  "Cinema, theater and concerts": "Lazer",
  Leisure: "Lazer",
};

const trechoFinal = (descricao: string) => descricao.split("|").pop()!.trim();

export function chaveDe(descricao: string): string {
  return trechoFinal(descricao).replace(/\s+\d+\/\d+$/, "").trim().toLowerCase();
}

/** Chave curta demais casaria com quase tudo. */
export const CHAVE_MINIMA = 3;

export function apelidoDe(t: TxRow, apelidos: Apelido[]): Apelido | null {
  const c = chaveDe(t.descricao);
  let melhor: Apelido | null = null;
  for (const a of apelidos) if (a.chave.length >= CHAVE_MINIMA && c.includes(a.chave) && (!melhor || a.chave.length > melhor.chave.length)) melhor = a;
  return melhor;
}

export function naoEhGasto(t: TxRow, marcas: Map<string, Marca>): boolean {
  if (marcas.get(t.id) === "nao_gasto") return true;
  // O Itaú só recebe o salário e repassa ao Nubank: toda saída de lá é dinheiro entre contas.
  if (t.origem === "itau" && t.valor > 0) return true;
  if (/same person|investment|credit card payment/i.test(t.categoriaPluggy ?? "")) return true;
  return /pagamento de fatura|pagamento recebido/i.test(t.descricao);
}

/** Antecipação de parcelas: 2+ parcelas da mesma compra na mesma data. */
export function antecipadas(txs: TxRow[]): Set<string> {
  const grupos = new Map<string, TxRow[]>();
  for (const t of txs) {
    if (!t.parcelaTotal || t.parcelaTotal < 2) continue;
    const k = `${t.data}|${chaveDe(t.descricao)}`;
    grupos.set(k, [...(grupos.get(k) ?? []), t]);
  }
  const ids = new Set<string>();
  for (const g of grupos.values()) if (g.length > 1) g.forEach((t) => ids.add(t.id));
  return ids;
}

export function foraDoComum(t: TxRow, marcas: Map<string, Marca>, ant: Set<string>): boolean {
  return marcas.get(t.id) === "atipico" || ant.has(t.id);
}

export function categoriaDe(t: TxRow, apelidos: Apelido[]): Categoria {
  return apelidoDe(t, apelidos)?.categoria ?? MAPA_PLUGGY[t.categoriaPluggy ?? ""] ?? "Outros";
}

export function nomeDe(t: TxRow, apelidos: Apelido[]): string {
  return apelidoDe(t, apelidos)?.nome ?? trechoFinal(t.descricao);
}
