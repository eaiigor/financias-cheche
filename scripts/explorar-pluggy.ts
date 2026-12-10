// Mostra a forma dos dados da Pluggy para ajustar categorias e padrões. Grava detalhes em data/explorar.json.
import { mkdirSync, writeFileSync } from "node:fs";
import { lerEnv } from "@/lib/env";
import { somarDias, hojeSP } from "@/lib/datas";
import { criarFontePluggy } from "@/pluggy/fonte";
import { carregarDotEnv } from "./_env";

carregarDotEnv();

const fonte = criarFontePluggy(lerEnv());
const item = await fonte.item();
const contas = await fonte.contas();
const desde = somarDias(hojeSP(), -90);

const categorias = new Map<string, number>();
const porConta = [];
for (const c of contas) {
  const txs = await fonte.transacoes(c.id, desde);
  for (const t of txs) categorias.set(t.category ?? "(sem)", (categorias.get(t.category ?? "(sem)") ?? 0) + 1);
  porConta.push({
    id: c.id,
    type: c.type,
    subtype: c.subtype,
    name: c.name,
    marketingName: c.marketingName,
    chavesConta: Object.keys(c),
    transacoes90d: txs.length,
    comParcela: txs.filter((t) => t.creditCardMetadata?.totalInstallments).length,
    chavesTransacao: txs[0] ? Object.keys(txs[0]) : [],
    exemplosDescricao: txs.slice(0, 15).map((t) => `${t.type} ${t.description}`),
    faturas: c.type === "CREDIT" ? (await fonte.faturas(c.id)).length : 0,
  });
}
const topCategorias = [...categorias.entries()].sort((a, b) => b[1] - a[1]).slice(0, 20);

mkdirSync("data", { recursive: true });
writeFileSync(
  "data/explorar.json",
  JSON.stringify({ item, contas: porConta, topCategorias }, null, 2),
);

console.log(`Item: ${item.status}, consentimento até ${item.consentExpiraEm ?? "?"}`);
for (const c of porConta) console.log(`- ${c.type}/${c.subtype} "${c.name}": ${c.transacoes90d} transações (${c.comParcela} parceladas)`);
console.log("Detalhes em data/explorar.json");
