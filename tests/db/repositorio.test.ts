import { abrirDb } from "@/db/cliente";
import {
  criarSimulacao,
  definirMarca,
  listarApelidos,
  listarMarcas,
  listarSimulacoes,
  removerSimulacao,
  salvarApelido,
} from "@/db/repositorio";

describe("repositório v2", () => {
  it("seed cria os 4 apelidos genéricos", () => {
    const db = abrirDb(":memory:");
    const ap = listarApelidos(db);
    expect(ap).toHaveLength(4);
    expect(ap).toContainEqual({ chave: "telefonica", nome: "Internet", categoria: "Contas da casa" });
  });

  it("salvarApelido faz upsert pela chave", () => {
    const db = abrirDb(":memory:");
    salvarApelido(db, { chave: "aurora", nome: "Shopee", categoria: "Compras" });
    salvarApelido(db, { chave: "aurora", nome: "Móveis", categoria: "Casa" });
    const aurora = listarApelidos(db).filter((a) => a.chave === "aurora");
    expect(aurora).toEqual([{ chave: "aurora", nome: "Móveis", categoria: "Casa" }]);
  });

  it("definirMarca com null remove a marca", () => {
    const db = abrirDb(":memory:");
    definirMarca(db, "t1", "atipico");
    expect(listarMarcas(db).get("t1")).toBe("atipico");
    definirMarca(db, "t1", "nao_gasto");
    expect(listarMarcas(db).get("t1")).toBe("nao_gasto");
    definirMarca(db, "t1", null);
    expect(listarMarcas(db).has("t1")).toBe(false);
  });

  it("simulações: criar, listar, remover", () => {
    const db = abrirDb(":memory:");
    criarSimulacao(db, { nome: "Shopee", total: 60000, parcelas: 6 });
    const [s] = listarSimulacoes(db);
    expect(s).toMatchObject({ nome: "Shopee", total: 60000, parcelas: 6 });
    removerSimulacao(db, s.id);
    expect(listarSimulacoes(db)).toEqual([]);
  });
});
