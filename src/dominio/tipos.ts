export type Centavos = number;

export type Origem = "itau" | "nubank_conta" | "nubank_cartao" | "outra";

/** Transação vinda da Pluggy, já mapeada (usada pelo sync). */
export interface Transacao {
  id: string;
  contaId: string;
  origem: Origem;
  data: string;
  descricao: string;
  /** > 0 saída, < 0 entrada */
  valor: Centavos;
  categoriaPluggy: string | null;
  parcela: { atual: number; total: number } | null;
}

/** Transação como o domínio lê do banco. */
export interface TxRow {
  id: string;
  origem: string;
  data: string;
  descricao: string;
  /** > 0 saída, < 0 entrada */
  valor: Centavos;
  categoriaPluggy: string | null;
  parcelaAtual: number | null;
  parcelaTotal: number | null;
}

export type Marca = "nao_gasto" | "atipico";

export type Categoria =
  | "Moradia"
  | "Contas da casa"
  | "Mercado"
  | "Comer fora"
  | "Delivery"
  | "Transporte"
  | "Saúde"
  | "Compras"
  | "Casa"
  | "Assinaturas"
  | "Lazer"
  | "Pix e transferências"
  | "Doações"
  | "Taxas"
  | "Outros";

export interface Apelido {
  chave: string;
  nome: string;
  categoria: Categoria;
}

export interface Simulacao {
  id: number;
  nome: string;
  total: Centavos;
  parcelas: number;
}

export interface FaturaRow {
  id: string;
  vence: string;
  fecha: string | null;
  total: Centavos;
}
