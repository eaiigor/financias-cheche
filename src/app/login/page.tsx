"use client";

import { useActionState } from "react";
import { entrar } from "./acoes";
import { Logo } from "@/ui/Logo";
import estilos from "./login.module.css";

export default function Login() {
  const [erro, acao, enviando] = useActionState(entrar, null);
  return (
    <main className={estilos.pagina}>
      <form action={acao} className={estilos.cartao}>
        <Logo className={estilos.logo} />
        <h1 className={estilos.titulo}>Financias do Cheché</h1>
        <p className={estilos.sub}>Suas finanças, só pra você.</p>
        <input
          className={estilos.campo}
          type="password"
          name="senha"
          placeholder="Senha"
          autoComplete="current-password"
          autoFocus
          required
        />
        <button className={estilos.botao} disabled={enviando}>
          {enviando ? "Entrando…" : "Entrar"}
        </button>
        {erro && <p className={estilos.erro}>{erro}</p>}
      </form>
    </main>
  );
}
