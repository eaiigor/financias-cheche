import { destinoDoArrasto, elastico } from "@/ui/gesto";

const L = 400; // largura da tela

describe("destinoDoArrasto", () => {
  it("arrastar mais de ~1/4 da tela para a esquerda vai para a próxima", () => {
    expect(destinoDoArrasto(0, -130, L, 500)).toBe(1);
    expect(destinoDoArrasto(1, -130, L, 500)).toBe(2);
  });
  it("para a direita volta", () => {
    expect(destinoDoArrasto(2, 130, L, 500)).toBe(1);
  });
  it("peteleco rápido troca mesmo sendo curto", () => {
    expect(destinoDoArrasto(0, -50, L, 180)).toBe(1);
  });
  it("arrasto curto e lento volta para a mesma", () => {
    expect(destinoDoArrasto(1, -60, L, 500)).toBe(1);
    expect(destinoDoArrasto(1, 10, L, 100)).toBe(1);
  });
  it("não passa das pontas", () => {
    expect(destinoDoArrasto(0, 200, L, 300)).toBe(0);
    expect(destinoDoArrasto(2, -200, L, 300)).toBe(2);
  });
});

describe("elastico", () => {
  it("nas pontas o arrasto 'estica' menos que o dedo", () => {
    expect(elastico(0, 100)).toBeCloseTo(35);
    expect(elastico(2, -100)).toBeCloseTo(-35);
  });
  it("no meio acompanha o dedo", () => {
    expect(elastico(1, 100)).toBe(100);
    expect(elastico(0, -100)).toBe(-100);
  });
});
