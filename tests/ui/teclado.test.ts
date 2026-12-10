import { comandoDaTecla } from "@/ui/teclado";
import { diaPorExtenso } from "@/ui/formato";

const tecla = (key: string, extra: Partial<{ ctrlKey: boolean; metaKey: boolean; altKey: boolean; emCampo: boolean }> = {}) => ({
  key,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  emCampo: false,
  ...extra,
});

describe("comandoDaTecla", () => {
  it("1, 2 e 3 trocam de tela", () => {
    expect(comandoDaTecla(tecla("1"))).toBe("hoje");
    expect(comandoDaTecla(tecla("2"))).toBe("gastos");
    expect(comandoDaTecla(tecla("3"))).toBe("meses");
  });
  it("R atualiza, maiúscula ou minúscula", () => {
    expect(comandoDaTecla(tecla("r"))).toBe("atualizar");
    expect(comandoDaTecla(tecla("R"))).toBe("atualizar");
  });
  it("ignora quando está digitando num campo", () => {
    expect(comandoDaTecla(tecla("1", { emCampo: true }))).toBeNull();
  });
  it("não rouba atalhos do navegador (Ctrl+R, Ctrl+1)", () => {
    expect(comandoDaTecla(tecla("r", { ctrlKey: true }))).toBeNull();
    expect(comandoDaTecla(tecla("1", { metaKey: true }))).toBeNull();
    expect(comandoDaTecla(tecla("2", { altKey: true }))).toBeNull();
  });
  it("outras teclas não fazem nada", () => {
    expect(comandoDaTecla(tecla("x"))).toBeNull();
  });
});

describe("diaPorExtenso", () => {
  it("dia da semana e data em português", () => {
    expect(diaPorExtenso("2026-12-09")).toBe("quarta-feira, 9 de dezembro");
    expect(diaPorExtenso("2027-01-01")).toBe("sexta-feira, 1 de janeiro");
  });
});
