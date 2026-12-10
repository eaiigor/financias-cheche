import type { TxRow } from "@/dominio/tipos";

let seq = 0;

export function tx(p: Partial<TxRow> = {}): TxRow {
  seq += 1;
  return {
    id: `t${seq}`,
    origem: "nubank_cartao",
    data: "2026-11-10",
    descricao: "COMPRA",
    valor: 1000,
    categoriaPluggy: null,
    parcelaAtual: null,
    parcelaTotal: null,
    ...p,
  };
}
