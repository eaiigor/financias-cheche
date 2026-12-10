/** Mensagem do erro; sessão expirada → volta para o login. */
export function tratarErro(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (/sem sessão/.test(msg)) window.location.href = "/login";
  return msg || "Algo deu errado.";
}
