import type { ContaRow } from "@/db/repositorio";
import type { FaturaRow, Origem, Transacao } from "@/dominio/tipos";
import { hojeSP } from "@/lib/datas";
import type { PluggyConta, PluggyFatura, PluggyTransacao } from "./fonte";

function centavos(v: number | null | undefined): number | null {
  return v === null || v === undefined ? null : Math.round(Math.abs(v) * 100);
}

/** Datas "só dia" vêm como meia-noite UTC; as demais são convertidas para o fuso de SP. */
function dataLocal(iso: string): string {
  return /T00:00:00(\.000)?Z$/.test(iso) ? iso.slice(0, 10) : hojeSP(new Date(iso));
}

function dia(iso: string | null | undefined): number | null {
  return iso ? Number(iso.slice(8, 10)) : null;
}

function origemDa(c: PluggyConta): Origem {
  const nome = `${c.name} ${c.marketingName ?? ""}`;
  if (/ita[uú]/i.test(nome)) return "itau";
  if (/\bnu\b|nubank|nu pagamentos/i.test(nome)) return c.type === "CREDIT" ? "nubank_cartao" : "nubank_conta";
  // O único cartão do usuário é o Nubank; nomes genéricos ("Cartão de Crédito") não podem virar "outra".
  if (c.type === "CREDIT") return "nubank_cartao";
  return "outra";
}

export function mapearConta(c: PluggyConta, agora: Date): ContaRow {
  const origem = origemDa(c);
  return {
    id: c.id,
    instituicao: origem.startsWith("nubank") ? "Nubank" : origem === "itau" ? "Itaú" : c.marketingName ?? c.name,
    origem,
    tipo: c.type,
    subtipo: c.subtype,
    nome: c.marketingName ?? c.name,
    saldo: Math.round(c.balance * 100),
    limite: centavos(c.creditData?.creditLimit),
    limiteDisponivel: centavos(c.creditData?.availableCreditLimit),
    diaFechamento: dia(c.creditData?.balanceCloseDate),
    diaVencimento: dia(c.creditData?.balanceDueDate),
    atualizadoEm: agora.toISOString(),
  };
}

export function mapearTransacao(t: PluggyTransacao, conta: ContaRow): Transacao {
  const valor = centavos(t.amount)!;
  const atual = t.creditCardMetadata?.installmentNumber;
  const total = t.creditCardMetadata?.totalInstallments;
  return {
    id: t.id,
    contaId: conta.id,
    origem: conta.origem as Origem,
    data: dataLocal(t.date),
    descricao: t.description,
    valor: t.type === "CREDIT" ? -valor : valor,
    categoriaPluggy: t.category,
    parcela: atual && total ? { atual, total } : null,
  };
}

export function mapearFatura(f: PluggyFatura): FaturaRow {
  return { id: f.id, vence: dataLocal(f.dueDate), fecha: f.billClosingDate ? dataLocal(f.billClosingDate) : null, total: Math.round(f.totalAmount * 100) };
}
