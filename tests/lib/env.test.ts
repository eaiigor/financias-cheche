import { lerEnv } from "@/lib/env";

const segredo = "x".repeat(32);

test("lê variáveis obrigatórias e aplica defaults", () => {
  const env = lerEnv({ PLUGGY_CLIENT_ID: "a", PLUGGY_CLIENT_SECRET: "b", SESSAO_SEGREDO: segredo });
  expect(env.PLUGGY_ITEM_ID).toBeNull();
  expect(env.SENHA_HASH).toBeNull();
  expect(env.DB_PATH).toBe("data/financas.db");
  expect(env.PORTA).toBe(3000);
});

test("falha sem client id, sem vazar valores na mensagem", () => {
  const fonte = { PLUGGY_CLIENT_SECRET: "segredo123", SESSAO_SEGREDO: segredo };
  expect(() => lerEnv(fonte)).toThrow(/PLUGGY_CLIENT_ID/);
  try {
    lerEnv(fonte);
  } catch (e) {
    expect(String(e)).not.toContain("segredo123");
  }
});

test("SESSAO_SEGREDO precisa de 32+ caracteres", () => {
  expect(() => lerEnv({ PLUGGY_CLIENT_ID: "a", PLUGGY_CLIENT_SECRET: "b", SESSAO_SEGREDO: "curto" })).toThrow(
    /SESSAO_SEGREDO/,
  );
});

test("strings vazias contam como ausentes", () => {
  const env = lerEnv({ PLUGGY_CLIENT_ID: "a", PLUGGY_CLIENT_SECRET: "b", SESSAO_SEGREDO: segredo, PLUGGY_ITEM_ID: "" });
  expect(env.PLUGGY_ITEM_ID).toBeNull();
});

test("aceita vários item ids separados por vírgula", () => {
  const env = lerEnv({ PLUGGY_CLIENT_ID: "a", PLUGGY_CLIENT_SECRET: "b", SESSAO_SEGREDO: segredo, PLUGGY_ITEM_ID: " id-itau , id-nubank " });
  expect(env.PLUGGY_ITEM_IDS).toEqual(["id-itau", "id-nubank"]);
  expect(lerEnv({ PLUGGY_CLIENT_ID: "a", PLUGGY_CLIENT_SECRET: "b", SESSAO_SEGREDO: segredo }).PLUGGY_ITEM_IDS).toEqual([]);
});
