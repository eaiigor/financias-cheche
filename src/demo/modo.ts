/** DEMO=1: dados fictícios, sem login e sem Pluggy (a versão pública do portfólio). */
export const ehDemo = (env: Record<string, string | undefined> = process.env) => env.DEMO === "1";
