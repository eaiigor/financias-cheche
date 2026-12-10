import { conferirSenha, gerarHash } from "@/auth/senha";
import { criarSessao, sessaoValida } from "@/auth/sessao";

test("hash e conferência", () => {
  const h = gerarHash("minha senha");
  expect(h).toMatch(/^[0-9a-f]+:[0-9a-f]+$/);
  expect(conferirSenha("minha senha", h)).toBe(true);
  expect(conferirSenha("outra", h)).toBe(false);
  expect(conferirSenha("minha senha", "lixo")).toBe(false);
});

test("sessão válida por 30 dias; adulterada, expirada ou com outro segredo é recusada", async () => {
  const s = "x".repeat(32);
  const t0 = Date.UTC(2026, 10, 15);
  const tok = await criarSessao(s, t0);
  expect(await sessaoValida(tok, s, t0 + 29 * 864e5)).toBe(true);
  expect(await sessaoValida(tok, s, t0 + 31 * 864e5)).toBe(false);
  expect(await sessaoValida(tok + "a", s, t0)).toBe(false);
  expect(await sessaoValida(tok, "y".repeat(32), t0)).toBe(false);
  expect(await sessaoValida(undefined, s, t0)).toBe(false);
  expect(await sessaoValida("semponto", s, t0)).toBe(false);
});
