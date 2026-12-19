import { criarFontePluggy } from "@/pluggy/fonte";
import { lerEnv } from "@/lib/env";

const env = lerEnv({ PLUGGY_CLIENT_ID: "a", PLUGGY_CLIENT_SECRET: "b", SESSAO_SEGREDO: "x".repeat(32), PLUGGY_ITEM_ID: "itau,nubank" });

function respostas(): typeof fetch {
  return (async (url: string) => {
    const u = new URL(url);
    const corpo = (d: unknown) => new Response(JSON.stringify(d), { status: 200 });
    if (u.pathname === "/auth") return corpo({ apiKey: "k" });
    if (u.pathname === "/items/itau") return corpo({ status: "UPDATED", consentExpiresAt: "2027-11-01T00:00:00Z", lastUpdatedAt: "2026-12-18T19:51:01.889Z" });
    if (u.pathname === "/items/nubank") return corpo({ status: "UPDATED", consentExpiresAt: "2027-10-01T00:00:00Z", lastUpdatedAt: null });
    if (u.pathname === "/accounts") return corpo({ results: [{ id: `acc-${u.searchParams.get("itemId")}` }] });
    if (u.pathname === "/bills" && u.searchParams.get("accountId") === "card")
      return corpo({ results: [{ id: "f1", dueDate: "2026-12-10T00:00:00.000Z", billClosingDate: "2026-12-03T00:00:00.000Z", totalAmount: 1487.8961 }] });
    return new Response("", { status: 404 });
  }) as typeof fetch;
}

test("junta contas de todos os itens; consentimento é o que vence primeiro", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = respostas();
  try {
    const fonte = criarFontePluggy(env);
    expect((await fonte.contas()).map((c) => c.id)).toEqual(["acc-itau", "acc-nubank"]);
    expect(await fonte.faturas("card")).toEqual([
      { id: "f1", dueDate: "2026-12-10T00:00:00.000Z", billClosingDate: "2026-12-03T00:00:00.000Z", totalAmount: 1487.8961 },
    ]);
    expect(await fonte.item()).toEqual({
      status: "UPDATED",
      consentExpiraEm: "2027-10-01",
      bancoAtualizadoEm: { itau: "2026-12-18T19:51:01.889Z", nubank: null },
    });
  } finally {
    globalThis.fetch = original;
  }
});

test("transações usam /v2 com dateFrom e seguem o cursor do next", async () => {
  const pedidos: string[] = [];
  const original = globalThis.fetch;
  globalThis.fetch = (async (url: string) => {
    const u = new URL(url);
    pedidos.push(u.pathname + u.search);
    const corpo = (d: unknown) => new Response(JSON.stringify(d), { status: 200 });
    if (u.pathname === "/auth") return corpo({ apiKey: "k" });
    if (u.searchParams.get("after") === "abc") return corpo({ results: [{ id: "t2" }], next: null });
    return corpo({ results: [{ id: "t1" }], next: "?accountId=acc&after=abc" });
  }) as typeof fetch;
  try {
    const txs = await criarFontePluggy(env).transacoes("acc", "2026-10-01");
    expect(txs.map((t) => t.id)).toEqual(["t1", "t2"]);
    expect(pedidos.slice(1)).toEqual(["/v2/transactions?accountId=acc&dateFrom=2026-10-01", "/v2/transactions?accountId=acc&after=abc"]);
  } finally {
    globalThis.fetch = original;
  }
});
