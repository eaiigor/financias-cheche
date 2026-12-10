import { contasDoMes } from "@/dominio/contasDoMes";
import type { Apelido, Marca } from "@/dominio/tipos";
import { tx } from "../ajuda/fabricas";

const apelidos: Apelido[] = [
  { chave: "ricardo mendes", nome: "Aluguel", categoria: "Moradia" },
  { chave: "camila duarte", nome: "Terapia", categoria: "Saúde" },
  { chave: "eletropaulo", nome: "Luz", categoria: "Contas da casa" },
  { chave: "sem uso", nome: "Nada", categoria: "Outros" },
];
const pix = (nome: string, data: string, valor: number) =>
  tx({ origem: "nubank_conta", descricao: `Transferência enviada pelo Pix|${nome}`, data, valor });

describe("contasDoMes", () => {
  const txs = [
    pix("RICARDO MENDES SOUZA", "2026-11-06", 135000),
    pix("Ricardo Mendes Souza", "2026-12-04", 135000),
    pix("Camila Duarte Ramos", "2026-11-12", 12000),
    pix("Camila Duarte Ramos", "2026-11-23", 12000),
    pix("Camila Duarte Ramos", "2026-12-07", 12000),
    pix("ELETROPAULO METROPOLITANA", "2026-11-06", 7245),
  ];
  const r = contasDoMes({ txs, apelidos, marcas: new Map<string, Marca>(), hoje: "2026-12-07" });

  it("status pago, parcial e pendente; pendentes primeiro", () => {
    expect(r.linhas.map((l) => [l.nome, l.status])).toEqual([
      ["Luz", "pendente"],
      ["Terapia", "parcial"],
      ["Aluguel", "pago"],
    ]);
  });
  it("detalhes de cada linha", () => {
    expect(r.linhas[1]).toMatchObject({ n: 1, nAnterior: 2, valor: 12000, valorAnterior: 24000 });
    expect(r.linhas[2]).toMatchObject({ valor: 135000, data: "2026-12-04", categoria: "Moradia" });
    expect(r.linhas[0]).toMatchObject({ valor: 0, valorAnterior: 7245, data: null });
  });
  it("falta pagar = parcial + pendente", () => {
    expect(r.faltaPagar).toBe(12000 + 7245);
  });
});
