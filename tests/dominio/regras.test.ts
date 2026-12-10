import { antecipadas, apelidoDe, categoriaDe, chaveDe, foraDoComum, naoEhGasto, nomeDe } from "@/dominio/regras";
import type { Apelido, Marca } from "@/dominio/tipos";
import { tx } from "../ajuda/fabricas";

const semMarcas = new Map<string, Marca>();

describe("chaveDe", () => {
  it("usa o trecho depois do último | em minúsculas", () => {
    expect(chaveDe("Transferência enviada pelo Pix|RICARDO MENDES SOUZA")).toBe("ricardo mendes souza");
  });
  it("tira o sufixo de parcela", () => {
    expect(chaveDe("Dl *Aliexpress Br Maga 2/12")).toBe("dl *aliexpress br maga");
  });
});

describe("apelidoDe", () => {
  const ap: Apelido[] = [
    { chave: "nu", nome: "Nu", categoria: "Outros" },
    { chave: "plano nucel", nome: "Celular", categoria: "Contas da casa" },
  ];
  it("escolhe a chave mais longa contida", () => {
    expect(apelidoDe(tx({ descricao: "Plano NuCel" }), ap)?.nome).toBe("Celular");
  });
  it("ignora chave vazia ou curta demais", () => {
    const ruins: Apelido[] = [{ chave: "", nome: "Tudo", categoria: "Outros" }, { chave: "a", nome: "A", categoria: "Outros" }];
    expect(apelidoDe(tx({ descricao: "Padaria" }), ruins)).toBeNull();
  });
  it("sem chave contida → null", () => {
    expect(apelidoDe(tx({ descricao: "Padaria" }), ap)).toBeNull();
  });
});

describe("naoEhGasto", () => {
  it.each([
    ["saída do Itaú", tx({ origem: "itau", valor: 240000, descricao: "Pix enviado Pix enviado" })],
    ["mesma pessoa", tx({ origem: "nubank_conta", categoriaPluggy: "Same person transfer" })],
    ["investimento", tx({ origem: "nubank_conta", categoriaPluggy: "Investments" })],
    ["pagamento de cartão", tx({ categoriaPluggy: "Credit card payment" })],
    ["pagamento de fatura", tx({ origem: "nubank_conta", descricao: "Pagamento de fatura" })],
  ])("%s → true", (_, t) => {
    expect(naoEhGasto(t, semMarcas)).toBe(true);
  });
  it("marca nao_gasto → true", () => {
    const t = tx();
    expect(naoEhGasto(t, new Map([[t.id, "nao_gasto"]]))).toBe(true);
  });
  it("compra comum → false", () => {
    expect(naoEhGasto(tx({ descricao: "Padaria" }), semMarcas)).toBe(false);
  });
  it("entrada no Itaú (salário) não é marcada como 'não é gasto'", () => {
    expect(naoEhGasto(tx({ origem: "itau", valor: -240000, categoriaPluggy: "Salary" }), semMarcas)).toBe(false);
  });
});

describe("antecipadas e foraDoComum", () => {
  it("2+ parcelas da mesma compra na mesma data são antecipação", () => {
    const a = tx({ descricao: "Mercado*Mercadolivre 6/12", data: "2026-10-14", parcelaAtual: 6, parcelaTotal: 12 });
    const b = tx({ descricao: "Mercado*Mercadolivre 7/12", data: "2026-10-14", parcelaAtual: 7, parcelaTotal: 12 });
    const c = tx({ descricao: "Mercado*Mercadolivre 5/12", data: "2026-10-03", parcelaAtual: 5, parcelaTotal: 12 });
    const ant = antecipadas([a, b, c]);
    expect(ant.has(a.id) && ant.has(b.id)).toBe(true);
    expect(ant.has(c.id)).toBe(false);
    expect(foraDoComum(a, semMarcas, ant)).toBe(true);
    expect(foraDoComum(c, new Map([[c.id, "atipico"]]), ant)).toBe(true);
    expect(foraDoComum(c, semMarcas, ant)).toBe(false);
  });
});

describe("categoriaDe e nomeDe", () => {
  const ap: Apelido[] = [{ chave: "ricardo mendes", nome: "Aluguel", categoria: "Moradia" }];
  it("apelido vence o mapa da Pluggy", () => {
    const t = tx({ descricao: "Transferência enviada pelo Pix|RICARDO MENDES SOUZA", categoriaPluggy: "Transfers" });
    expect(categoriaDe(t, ap)).toBe("Moradia");
    expect(nomeDe(t, ap)).toBe("Aluguel");
  });
  it("mapa da Pluggy", () => {
    expect(categoriaDe(tx({ categoriaPluggy: "Food delivery" }), ap)).toBe("Delivery");
    expect(categoriaDe(tx({ categoriaPluggy: "Rent" }), ap)).toBe("Moradia");
  });
  it("desconhecida → Outros", () => {
    expect(categoriaDe(tx({ categoriaPluggy: "Algo novo" }), ap)).toBe("Outros");
  });
  it("nome sem apelido é o trecho depois do |", () => {
    expect(nomeDe(tx({ descricao: "Compra no débito|ACADEMIA" }), ap)).toBe("ACADEMIA");
  });
});
