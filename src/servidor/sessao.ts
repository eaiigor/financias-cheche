import "server-only";
import { cookies } from "next/headers";
import { NOME_COOKIE, sessaoValida } from "@/auth/sessao";
import { ehDemo } from "@/demo/modo";
import { lerEnv } from "@/lib/env";

export async function exigirSessao(): Promise<void> {
  if (ehDemo()) return; // a demo é pública e só tem dados fictícios
  const token = (await cookies()).get(NOME_COOKIE)?.value;
  if (!(await sessaoValida(token, lerEnv().SESSAO_SEGREDO, Date.now()))) throw new Error("sem sessão");
}
