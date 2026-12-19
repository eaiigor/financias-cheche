import { abrirDb } from "@/db/cliente";
import { definirMarca, lerConsentimento, listarBancosAtualizados, listarContas, listarFaturas, listarMarcas, listarTransacoes, ultimaSync } from "@/db/repositorio";
import type { FontePluggy, PluggyConta, PluggyTransacao } from "@/pluggy/fonte";
import { sincronizar } from "@/sync/sincronizar";

const contas: PluggyConta[] = [
  {
    id: "itau",
    itemId: "item-itau",
    type: "BANK",
    subtype: "CHECKING_ACCOUNT",
    name: "Itaú",
    marketingName: null,
    balance: 1200,
    creditData: null,
  },
  {
    id: "card",
    itemId: "item-nubank",
    type: "CREDIT",
    subtype: "CREDIT_CARD",
    name: "Nubank",
    marketingName: null,
    balance: 300,
    creditData: {
      creditLimit: 5000,
      availableCreditLimit: 4700,
      balanceCloseDate: "2026-12-03T00:00:00Z",
      balanceDueDate: "2026-12-10T00:00:00Z",
    },
  },
];

function tx(id: string, date: string, amount: number, type: "DEBIT" | "CREDIT", description: string): PluggyTransacao {
  return { id, date: `${date}T12:00:00Z`, amount, type, description, category: null, creditCardMetadata: null };
}

const transacoes: Record<string, PluggyTransacao[]> = {
  itau: [
    tx("s1", "2026-09-05", 2400.00, "CREDIT", "SALARIO"),
    tx("s2", "2026-10-05", 2400.00, "CREDIT", "SALARIO"),
    tx("s3", "2026-11-05", 2400.00, "CREDIT", "SALARIO"),
  ],
  card: [tx("t1", "2026-11-10", 45.9, "DEBIT", "IFOOD")],
};

function fonteFalsa(opcoes: { falharEm?: string } = {}) {
  const pedidos: { contaId: string; desde: string }[] = [];
  const fonte: FontePluggy = {
    item: async () => ({
      status: "UPDATED",
      consentExpiraEm: "2027-10-01",
      bancoAtualizadoEm: { "item-itau": "2026-11-14T19:51:00Z", "item-nubank": null },
    }),
    contas: async () => contas,
    transacoes: async (contaId, desde) => {
      pedidos.push({ contaId, desde });
      if (opcoes.falharEm === contaId) throw new Error("Pluggy fora do ar");
      return transacoes[contaId] ?? [];
    },
    faturas: async (contaId) =>
      contaId === "card"
        ? [
            { id: "f1", dueDate: "2026-12-10T00:00:00.000Z", billClosingDate: "2026-12-03T00:00:00.000Z", totalAmount: 1487.8961 },
            { id: "f0", dueDate: "2026-11-10T00:00:00.000Z", billClosingDate: null, totalAmount: 1530.5498 },
          ]
        : [],
  };
  return { fonte, pedidos };
}

test("grava contas, transações, faturas e consentimento", async () => {
  const db = abrirDb(":memory:");
  const r = await sincronizar(db, fonteFalsa().fonte, new Date("2026-11-15T12:00:00Z"));
  expect(r).toEqual({ contas: 2, transacoes: 4, faturas: 2 });
  expect(listarContas(db)).toHaveLength(2);
  expect(listarFaturas(db)).toEqual([
    { id: "f1", vence: "2026-12-10", fecha: "2026-12-03", total: 148790 },
    { id: "f0", vence: "2026-11-10", fecha: null, total: 153055 },
  ]);
  expect(lerConsentimento(db)).toBe("2027-10-01");
  expect(ultimaSync(db)).toMatchObject({ ok: true });
});

test("re-sync não duplica e mantém as marcas", async () => {
  const db = abrirDb(":memory:");
  const { fonte } = fonteFalsa();
  await sincronizar(db, fonte, new Date("2026-11-15T12:00:00Z"));
  definirMarca(db, "t1", "atipico");
  await sincronizar(db, fonte, new Date("2026-11-16T12:00:00Z"));
  expect(listarTransacoes(db, "2000-01-01")).toHaveLength(4);
  expect(listarFaturas(db)).toHaveLength(2);
  expect(listarMarcas(db).get("t1")).toBe("atipico");
});

test("falha no meio não grava nada e registra o erro", async () => {
  const db = abrirDb(":memory:");
  await expect(sincronizar(db, fonteFalsa({ falharEm: "card" }).fonte, new Date())).rejects.toThrow("Pluggy fora do ar");
  expect(listarContas(db)).toHaveLength(0);
  expect(listarFaturas(db)).toHaveLength(0);
  expect(ultimaSync(db)).toMatchObject({ ok: false, mensagem: "Pluggy fora do ar" });
});

test("primeira sync pede 365 dias, depois 45", async () => {
  const db = abrirDb(":memory:");
  const { fonte, pedidos } = fonteFalsa();
  await sincronizar(db, fonte, new Date("2026-11-15T12:00:00Z"));
  expect(pedidos[0].desde).toBe("2025-11-15");
  pedidos.length = 0;
  await sincronizar(db, fonte, new Date("2026-11-15T12:00:00Z"));
  expect(pedidos[0].desde).toBe("2026-10-01");
});

test("guarda quando a Pluggy buscou os dados em cada banco", async () => {
  const db = abrirDb(":memory:");
  await sincronizar(db, fonteFalsa().fonte, new Date("2026-11-15T12:00:00Z"));
  // Nubank veio sem data: não inventa uma.
  expect(listarBancosAtualizados(db)).toEqual([{ banco: "Itaú", em: "2026-11-14T19:51:00Z" }]);
});

test("o que sumiu da Pluggy (ex.: parcelas antecipadas) sai do app; o que é mais antigo que a janela fica", async () => {
  const db = abrirDb(":memory:");
  const { fonte } = fonteFalsa();
  const parcelaFutura = tx("p9", "2026-12-10", 100, "DEBIT", "LOJA 9/10");
  transacoes.card.push(parcelaFutura);
  try {
    await sincronizar(db, fonte, new Date("2026-11-15T12:00:00Z"));
    expect(listarTransacoes(db, "2000-01-01").map((t) => t.id)).toContain("p9");
    transacoes.card.pop();
    await sincronizar(db, fonte, new Date("2026-11-16T12:00:00Z"));
    const ids = listarTransacoes(db, "2000-01-01").map((t) => t.id);
    expect(ids).not.toContain("p9");
    // s1 (set/2026) está fora da janela de 45 dias e não veio na 2ª busca: continua.
    expect(ids).toContain("s1");
  } finally {
    if (transacoes.card.at(-1)?.id === "p9") transacoes.card.pop();
  }
});

test("se a Pluggy devolver uma conta sem nenhuma transação, nada é apagado", async () => {
  const db = abrirDb(":memory:");
  const { fonte } = fonteFalsa();
  await sincronizar(db, fonte, new Date("2026-11-15T12:00:00Z"));
  const antes = listarTransacoes(db, "2000-01-01").length;
  await sincronizar(db, { ...fonte, transacoes: async () => [] }, new Date("2026-11-16T12:00:00Z"));
  expect(listarTransacoes(db, "2000-01-01")).toHaveLength(antes);
});
