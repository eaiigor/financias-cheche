import { formatarBRL, lerReais } from "@/lib/dinheiro";

test("formata reais", () => {
  expect(formatarBRL(22372)).toBe("R$ 223,72");
  expect(formatarBRL(379369)).toBe("R$ 3.793,69");
  expect(formatarBRL(7600, { semCentavos: true })).toBe("R$ 76");
  expect(formatarBRL(7690, { semCentavos: true })).toBe("R$ 76");
  expect(formatarBRL(-5000)).toBe("-R$ 50,00");
});

test("lê valores digitados em reais", () => {
  expect(lerReais("1.300,00")).toBe(130000);
  expect(lerReais("1300")).toBe(130000);
  expect(lerReais("19,9")).toBe(1990);
  expect(lerReais("R$ 34,90")).toBe(3490);
  expect(lerReais(" 0 ")).toBe(0);
  expect(lerReais("abc")).toBeNull();
  expect(lerReais("")).toBeNull();
  expect(lerReais("-5")).toBeNull();
});
