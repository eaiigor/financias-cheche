import type { Apelido } from "@/dominio/tipos";
import type { Db } from "./cliente";
import { apelidos } from "./schema";

export const APELIDOS_INICIAIS: Apelido[] = [
  { chave: "telefonica", nome: "Internet", categoria: "Contas da casa" },
  { chave: "saneamento basico", nome: "Água", categoria: "Contas da casa" },
  { chave: "eletropaulo", nome: "Luz", categoria: "Contas da casa" },
  { chave: "plano nucel", nome: "Celular", categoria: "Contas da casa" },
];

export function seedSeVazio(db: Db): void {
  if (db.select().from(apelidos).limit(1).all().length > 0) return;
  db.insert(apelidos).values(APELIDOS_INICIAIS).run();
}
