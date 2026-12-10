// Token de sessão assinado com HMAC via Web Crypto, para funcionar também no middleware (edge).

export const NOME_COOKIE = "sessao";
export const DURACAO_SESSAO_MS = 30 * 86_400_000;

const codificador = new TextEncoder();

function base64url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function deBase64url(texto: string): string {
  return atob(texto.replace(/-/g, "+").replace(/_/g, "/"));
}

async function assinar(dados: string, segredo: string): Promise<string> {
  const chave = await crypto.subtle.importKey("raw", codificador.encode(segredo), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
  ]);
  return base64url(new Uint8Array(await crypto.subtle.sign("HMAC", chave, codificador.encode(dados))));
}

export async function criarSessao(segredo: string, agora: number): Promise<string> {
  const corpo = base64url(codificador.encode(JSON.stringify({ exp: agora + DURACAO_SESSAO_MS })));
  return `${corpo}.${await assinar(corpo, segredo)}`;
}

export async function sessaoValida(token: string | undefined, segredo: string, agora: number): Promise<boolean> {
  if (!token) return false;
  const [corpo, assinatura] = token.split(".");
  if (!corpo || !assinatura) return false;
  if ((await assinar(corpo, segredo)) !== assinatura) return false;
  try {
    const { exp } = JSON.parse(deBase64url(corpo)) as { exp: number };
    return typeof exp === "number" && agora < exp;
  } catch {
    return false;
  }
}
