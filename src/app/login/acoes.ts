"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { conferirSenha } from "@/auth/senha";
import { criarSessao, DURACAO_SESSAO_MS, NOME_COOKIE } from "@/auth/sessao";
import { lerEnv } from "@/lib/env";

export async function entrar(_estado: string | null, form: FormData): Promise<string | null> {
  const env = lerEnv();
  if (!env.SENHA_HASH) return "Defina a senha com npm run definir-senha -- <senha>";
  if (!conferirSenha(String(form.get("senha") ?? ""), env.SENHA_HASH)) {
    await new Promise((r) => setTimeout(r, 500));
    return "Senha incorreta";
  }
  (await cookies()).set(NOME_COOKIE, await criarSessao(env.SESSAO_SEGREDO, Date.now()), {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
    maxAge: DURACAO_SESSAO_MS / 1000,
  });
  redirect("/");
}
