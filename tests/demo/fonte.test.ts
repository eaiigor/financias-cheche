import { abrirDb } from "@/db/cliente";
import { criarFonteDemo, prepararDbDemo } from "@/demo/fonte";
import { montarPainel } from "@/servidor/painel";

const agora = new Date("2026-12-09T15:00:00Z"); // 12h em São Paulo

describe("fonte de demonstração", () => {
  it("é sempre igual para o mesmo dia (dados estáveis entre recargas)", async () => {
    const a = criarFonteDemo(agora);
    const b = criarFonteDemo(new Date("2026-12-09T20:00:00Z"));
    const [contaA] = await a.contas();
    expect(await a.transacoes(contaA.id, "2026-01-01")).toEqual(await b.transacoes(contaA.id, "2026-01-01"));
  });

  it("não inventa movimentos no futuro, exceto parcelas do cartão", async () => {
    const f = criarFonteDemo(agora);
    for (const c of await f.contas()) {
      for (const t of await f.transacoes(c.id, "2026-01-01")) {
        if (t.date.slice(0, 10) > "2026-12-09") expect(t.creditCardMetadata?.installmentNumber ?? 0).toBeGreaterThan(1);
      }
    }
  });

  it("monta um painel completo e coerente", async () => {
    const db = abrirDb(":memory:");
    await prepararDbDemo(db, agora);
    const p = montarPainel(db, agora);

    expect(p.conta.saldo).toBeGreaterThan(0);
    expect(p.cartao.limite).toBeGreaterThan(0);
    expect(p.cartao.usado + p.cartao.disponivel).toBe(p.cartao.limite);
    expect(p.cartao.aberta.total).toBeGreaterThan(0);
    expect(p.cartao.ultima?.paga).toBe(true);
    expect(p.balancete).not.toBeNull(); // detecta a 2ª parte do salário
    expect(p.contasDoMes.linhas.map((l) => l.nome)).toEqual(expect.arrayContaining(["Aluguel", "Terapia", "Luz", "Internet"]));
    expect(p.gastos["2026-11"].categorias.length).toBeGreaterThanOrEqual(6);
    expect(p.meses.every((m) => m.entrou > 0 && m.saiu > 0)).toBe(true);
    expect(p.proximas.lista.some((f) => f.parcelas > 0)).toBe(true);
    expect(p.atualizadoEm).not.toBeNull();
  });

  it("gasta perto do que ganha, como uma pessoa de verdade", async () => {
    const db = abrirDb(":memory:");
    await prepararDbDemo(db, agora);
    const p = montarPainel(db, agora);
    const nov = p.meses.find((m) => m.mes === "2026-11")!;
    expect(nov.saiu / nov.entrou).toBeGreaterThan(0.7);
    expect(nov.saiu / nov.entrou).toBeLessThan(1.3);
  });
});

it("sincronizar de novo no dia seguinte não duplica nada", async () => {
  const { listarTransacoes } = await import("@/db/repositorio");
  const { sincronizar } = await import("@/sync/sincronizar");
  const db = abrirDb(":memory:");
  await prepararDbDemo(db, agora);
  const ate9 = () => listarTransacoes(db, "2026-01-01").filter((t) => t.data <= "2026-12-09" && !t.parcelaTotal).length;
  const antes = ate9();
  const amanha = new Date("2026-12-10T15:00:00Z");
  await sincronizar(db, criarFonteDemo(amanha), amanha);
  expect(ate9()).toBe(antes);
});

test("mostra quando cada banco foi lido, como no app de verdade", async () => {
  const db = abrirDb(":memory:");
  await prepararDbDemo(db, agora);
  expect(montarPainel(db, agora).bancos.map((b) => b.banco)).toEqual(["Itaú", "Nubank"]);
});
