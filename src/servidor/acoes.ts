"use server";

import { removerAntecipacaoSim, removerPagamentoFaturaSim, removerSimulacao } from "@/db/repositorio";
import { criarFonteDemo } from "@/demo/fonte";
import { ehDemo } from "@/demo/modo";
import type { Categoria, Marca } from "@/dominio/tipos";
import { hojeSP } from "@/lib/datas";
import { lerEnv } from "@/lib/env";
import { criarFontePluggy } from "@/pluggy/fonte";
import { pegarDb } from "./db";
import { fazerAtualizar, fazerCriarSimulacao, fazerSalvarMovimento, fazerSimularAntecipacao, fazerSimularPagamentoFatura } from "./operacoes";
import { montarPainel, type Painel } from "./painel";
import { exigirSessao } from "./sessao";

const painel = async () => montarPainel(await pegarDb(), new Date());

export async function acaoSalvarMovimento(e: {
  txId: string;
  nome: string;
  categoria: Categoria;
  marca: Marca | null;
}): Promise<Painel> {
  await exigirSessao();
  fazerSalvarMovimento(await pegarDb(), e);
  return painel();
}

export async function acaoCriarSimulacao(e: { nome: string; valor: string; parcelas: number }): Promise<Painel> {
  await exigirSessao();
  fazerCriarSimulacao(await pegarDb(), e);
  return painel();
}

export async function acaoRemoverSimulacao(id: number): Promise<Painel> {
  await exigirSessao();
  if (!Number.isInteger(id)) throw new Error("Simulação inválida");
  removerSimulacao(await pegarDb(), id);
  return painel();
}

export async function acaoSimularAntecipacao(e: { chaves: string[]; valorComDesconto: string }): Promise<Painel> {
  await exigirSessao();
  const chaves = Array.isArray(e?.chaves) ? e.chaves.map(String).slice(0, 50) : [];
  fazerSimularAntecipacao(await pegarDb(), { chaves, valorComDesconto: String(e?.valorComDesconto ?? "") }, hojeSP());
  return painel();
}

export async function acaoRemoverAntecipacao(chave: string): Promise<Painel> {
  await exigirSessao();
  removerAntecipacaoSim(await pegarDb(), String(chave));
  return painel();
}

export async function acaoSimularPagamentoFatura(e: { valor: string }): Promise<Painel> {
  await exigirSessao();
  fazerSimularPagamentoFatura(await pegarDb(), { valor: String(e?.valor ?? "") }, hojeSP());
  return painel();
}

export async function acaoRemoverPagamentoFatura(): Promise<Painel> {
  await exigirSessao();
  removerPagamentoFaturaSim(await pegarDb());
  return painel();
}

export async function acaoAtualizar(e: { forcar: boolean }): Promise<Painel> {
  await exigirSessao();
  const fonte = ehDemo() ? () => criarFonteDemo(new Date()) : () => criarFontePluggy(lerEnv());
  await fazerAtualizar(await pegarDb(), fonte, new Date(), { forcar: e?.forcar === true });
  return painel();
}
