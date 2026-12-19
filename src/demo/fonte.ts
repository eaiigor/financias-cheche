// Modo demonstração: uma "Pluggy" de mentira com ~7 meses de vida financeira fictícia.
// Passa pela mesma sincronização, regras e telas do app real. Nenhum dado aqui é de verdade.
import type { Db } from "@/db/cliente";
import { salvarApelido } from "@/db/repositorio";
import { anoMes, dataNoMes, diaDoMes, hojeSP, mesRef, somarDias, somarMeses } from "@/lib/datas";
import type { FontePluggy, PluggyConta, PluggyFatura, PluggyTransacao } from "@/pluggy/fonte";
import { sincronizar } from "@/sync/sincronizar";

const ITAU = "demo-itau";
const CONTA = "demo-nuconta";
const CARTAO = "demo-cartao";
const FECHA = 3;
const VENCE = 10;
const PAGA_NO_DIA = 6; // paga a fatura logo depois de fechar
const LIMITE = 800000;
const DONO = "Cheché Demo";

/** Apelidos que a pessoa da demo já deu (os genéricos de contas da casa vêm do seed). */
const APELIDOS_DEMO = [
  { chave: "ricardo mendes", nome: "Aluguel", categoria: "Moradia" as const },
  { chave: "camila duarte", nome: "Terapia", categoria: "Saúde" as const },
];

interface Mov {
  conta: string;
  data: string;
  descricao: string;
  centavos: number;
  tipo: "DEBIT" | "CREDIT";
  categoria: string;
  parcela?: { n: number; total: number };
}

/** Sorteio determinístico: a mesma data gera sempre os mesmos números. */
function sorteio(semente: string): () => number {
  let h = 2166136261;
  for (const c of semente) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const entre = (r: () => number, min: number, max: number) => Math.round((min + r() * (max - min)) * 100);
const umDe = <T,>(r: () => number, xs: T[]) => xs[Math.floor(r() * xs.length)];
const diaDaSemana = (d: string) => new Date(`${d}T12:00:00Z`).getUTCDay();
const fechamento = (mes: string) => dataNoMes(...anoMes(mes), FECHA);

/** Compras parceladas, em meses relativos ao atual. */
const PARCELADAS = [
  { meses: -5, dia: 11, descricao: "Fast Shop", total: 199900, vezes: 10 },
  { meses: -4, dia: 16, descricao: "Magazine Luiza", total: 144000, vezes: 6 },
  { meses: -1, dia: 21, descricao: "Decathlon", total: 38970, vezes: 3 },
];

function gerar(hoje: string): { movs: Mov[]; faturas: PluggyFatura[]; saldoConta: number; usadoCartao: number } {
  const mesAtual = mesRef(hoje);
  const inicio = `${somarMeses(mesAtual, -7)}-01`;
  const cartao: Mov[] = [];
  const outros: Mov[] = [];
  const add = (lista: Mov[], m: Mov) => lista.push(m);

  for (let d = inicio; d <= hoje; d = somarDias(d, 1)) {
    const r = sorteio(d);
    const dia = diaDoMes(d);
    const semana = diaDaSemana(d);

    // Salário em duas partes no Itaú, repassado na hora para o Nubank.
    if (dia === 5 || dia === 20) {
      const valor = dia === 5 ? 240000 : 210000;
      add(outros, { conta: ITAU, data: d, descricao: "SALARIO ACME TECNOLOGIA LTDA", centavos: valor, tipo: "CREDIT", categoria: "Salary" });
      add(outros, { conta: ITAU, data: d, descricao: `PIX ENVIADO|${DONO}`, centavos: valor, tipo: "DEBIT", categoria: "Same person transfer" });
      add(outros, { conta: CONTA, data: d, descricao: `Transferência recebida pelo Pix|${DONO}`, centavos: valor, tipo: "CREDIT", categoria: "Same person transfer" });
    }

    // Contas fixas, pagas pela conta do Nubank.
    const pix = (nome: string, centavos: number) =>
      add(outros, { conta: CONTA, data: d, descricao: `Transferência enviada pelo Pix|${nome}`, centavos, tipo: "DEBIT", categoria: "Transfers" });
    const boleto = (nome: string, centavos: number, categoria: string) =>
      add(outros, { conta: CONTA, data: d, descricao: `Pagamento de boleto|${nome}`, centavos, tipo: "DEBIT", categoria });
    if (dia === 5) pix("RICARDO MENDES SOUZA", 135000);
    if (dia === 8 || dia === 22) pix("Camila Duarte Ramos", 15000);
    if (dia === 7) add(outros, { conta: CONTA, data: d, descricao: "Plano NuCel", centavos: 4500, tipo: "DEBIT", categoria: "Mobile" });
    if (dia === 9) boleto("TELEFONICA BRASIL S A", 10990, "Telecommunications");
    if (dia === 12) boleto("ELETROPAULO METROPOLITANA", entre(r, 85, 140), "Electricity");
    if (dia === 15) boleto("CIA SANEAMENTO BASICO SP", entre(r, 60, 90), "Water");
    if (r() < 0.05) pix(umDe(r, ["João Pedro Alves", "Mariana Lopes", "Bruno Carvalho Neto"]), entre(r, 20, 80));

    // Cartão: o dia a dia.
    const compra = (descricao: string, centavos: number, categoria: string) =>
      add(cartao, { conta: CARTAO, data: d, descricao, centavos, tipo: "DEBIT", categoria });
    if (semana === 6) compra(umDe(r, ["Pao de Acucar", "Carrefour", "Assai Atacadista"]), entre(r, 90, 210), "Groceries");
    if (r() < 0.15) compra(umDe(r, ["iFood *Restaurante", "iFood *Pizzaria", "iFood *Japones"]), entre(r, 35, 80), "Food delivery");
    if (r() < 0.2) compra("Uber *Trip", entre(r, 14, 38), "Taxi and ride-hailing");
    if (r() < 0.12) compra(umDe(r, ["Padaria Real", "Coco Bambu", "Burger King", "Starbucks", "Bar do Zé"]), entre(r, 25, 110), "Eating out");
    if (r() < 0.04) compra("Drogasil", entre(r, 25, 90), "Pharmacy");
    if (r() < 0.03) compra("Amazon Marketplace", entre(r, 40, 180), "Online shopping");
    if (dia === 14) compra("Spotify", 2190, "Digital services");
    if (dia === 17) compra("Netflix.com", 4490, "Digital services");
    if (dia === 2) compra("Smart Fit", 11990, "Leisure");
  }

  // Parcelas: cada uma vira um lançamento no mês em que cai (as futuras inclusive).
  for (const p of PARCELADAS) {
    const [a, m] = anoMes(somarMeses(mesAtual, p.meses));
    const parcela = Math.round(p.total / p.vezes);
    for (let i = 0; i < p.vezes; i++) {
      const [ai, mi] = anoMes(somarMeses(`${a}-${String(m).padStart(2, "0")}`, i));
      const data = dataNoMes(ai, mi, p.dia);
      if (i === 0 && data > hoje) break;
      cartao.push({ conta: CARTAO, data, descricao: `${p.descricao} ${i + 1}/${p.vezes}`, centavos: parcela, tipo: "DEBIT", categoria: "Shopping", parcela: { n: i + 1, total: p.vezes } });
    }
  }

  // Faturas fechadas e o pagamento de cada uma.
  const faturas: PluggyFatura[] = [];
  const totalDaFatura = new Map<string, number>();
  for (let mes = somarMeses(mesRef(inicio), 1); fechamento(mes) <= hoje; mes = somarMeses(mes, 1)) {
    const de = fechamento(somarMeses(mes, -1));
    const ate = fechamento(mes);
    const total = cartao.filter((t) => t.data >= de && t.data < ate).reduce((s, t) => s + t.centavos, 0);
    totalDaFatura.set(mes, total);
    const vence = dataNoMes(...anoMes(mes), VENCE);
    faturas.push({ id: `demo-fatura-${mes}`, dueDate: `${vence}T00:00:00.000Z`, billClosingDate: `${ate}T00:00:00.000Z`, totalAmount: total / 100 });
    const pagaEm = dataNoMes(...anoMes(mes), PAGA_NO_DIA);
    if (pagaEm <= hoje) outros.push({ conta: CONTA, data: pagaEm, descricao: "Pagamento de fatura", centavos: total, tipo: "DEBIT", categoria: "Credit card payment" });
  }

  // Saldo: um colchão fixo mais o que entrou e saiu da conta neste mês.
  const doMes = outros.filter((t) => t.conta === CONTA && t.data.startsWith(mesAtual));
  const saldoConta = Math.max(12000, 300000 + doMes.reduce((s, t) => s + (t.tipo === "CREDIT" ? t.centavos : -t.centavos), 0));

  // Limite usado: o que ainda não foi pago (fatura aberta, parcelas futuras e a fechada que espera pagamento).
  const ultimoFechamento = diaDoMes(hoje) >= FECHA ? fechamento(mesAtual) : fechamento(somarMeses(mesAtual, -1));
  const esperando = diaDoMes(hoje) >= FECHA && diaDoMes(hoje) < PAGA_NO_DIA ? (totalDaFatura.get(mesAtual) ?? 0) : 0;
  const usadoCartao = cartao.filter((t) => t.data >= ultimoFechamento).reduce((s, t) => s + t.centavos, 0) + esperando;

  return { movs: [...outros, ...cartao], faturas, saldoConta, usadoCartao };
}

/** Id pelo conteúdo: estável entre dias, para a ressincronização não duplicar nada. */
function idsEstaveis(movs: Mov[]): string[] {
  const vistos = new Map<string, number>();
  return movs.map((m) => {
    const base = `demo|${m.conta}|${m.data}|${m.descricao}|${m.centavos}`;
    const n = (vistos.get(base) ?? 0) + 1;
    vistos.set(base, n);
    return n === 1 ? base : `${base}|${n}`;
  });
}

const paraPluggy = (m: Mov, id: string): PluggyTransacao => ({
  id,
  date: `${m.data}T00:00:00.000Z`,
  description: m.descricao,
  amount: m.centavos / 100,
  type: m.tipo,
  category: m.categoria,
  creditCardMetadata: m.parcela ? { installmentNumber: m.parcela.n, totalInstallments: m.parcela.total } : null,
});

export function criarFonteDemo(agora: Date): FontePluggy {
  const hoje = hojeSP(agora);
  const { movs, faturas, saldoConta, usadoCartao } = gerar(hoje);
  const proximoFechamento = diaDoMes(hoje) >= FECHA ? fechamento(somarMeses(mesRef(hoje), 1)) : fechamento(mesRef(hoje));
  const contas: PluggyConta[] = [
    { id: ITAU, itemId: "demo-itau", type: "BANK", subtype: "CHECKING_ACCOUNT", name: "Conta Corrente Itaú", marketingName: "Itaú", balance: 12.34, creditData: null },
    { id: CONTA, itemId: "demo-nubank", type: "BANK", subtype: "CHECKING_ACCOUNT", name: "Nu Pagamentos", marketingName: "Nubank", balance: saldoConta / 100, creditData: null },
    {
      id: CARTAO,
      itemId: "demo-nubank",
      type: "CREDIT",
      subtype: "CREDIT_CARD",
      name: "Nubank Ultravioleta",
      marketingName: "Nubank",
      balance: usadoCartao / 100,
      creditData: {
        creditLimit: LIMITE / 100,
        availableCreditLimit: (LIMITE - usadoCartao) / 100,
        balanceCloseDate: `${proximoFechamento}T00:00:00.000Z`,
        balanceDueDate: `${somarDias(proximoFechamento, VENCE - FECHA)}T00:00:00.000Z`,
      },
    },
  ];
  const ids = idsEstaveis(movs);
  const comId = movs.map((m, i) => ({ m, t: paraPluggy(m, ids[i]) }));
  return {
    // Como no MeuPluggy: cada banco é lido uma vez por dia, em horários diferentes.
    item: async () => ({
      status: "UPDATED",
      consentExpiraEm: null,
      bancoAtualizadoEm: {
        "demo-itau": new Date(agora.getTime() - 3 * 3_600_000).toISOString(),
        "demo-nubank": new Date(agora.getTime() - 9 * 3_600_000).toISOString(),
      },
    }),
    contas: async () => contas,
    transacoes: async (contaId, desde) => comId.filter(({ m }) => m.conta === contaId && m.data >= desde).map(({ t }) => t),
    faturas: async (contaId) => (contaId === CARTAO ? faturas : []),
  };
}

/** Enche um banco vazio com a vida financeira da demo. */
export async function prepararDbDemo(db: Db, agora: Date): Promise<void> {
  for (const a of APELIDOS_DEMO) salvarApelido(db, a);
  await sincronizar(db, criarFonteDemo(agora), agora);
}
