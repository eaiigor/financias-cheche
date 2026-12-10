import { dataNoMes, diasEntre, hojeSP, mesRef, somarDias, somarMeses, ultimoDia } from "@/lib/datas";

test("hoje no fuso de São Paulo", () => {
  expect(hojeSP(new Date("2026-11-16T02:00:00Z"))).toBe("2026-11-15");
  expect(hojeSP(new Date("2026-11-16T04:00:00Z"))).toBe("2026-11-16");
});
test("aritmética de datas", () => {
  expect(somarDias("2026-11-30", 1)).toBe("2026-12-01");
  expect(somarDias("2026-03-01", -1)).toBe("2026-02-28");
  expect(diasEntre("2026-11-01", "2026-11-30")).toBe(29);
  expect(ultimoDia(2028, 2)).toBe(29);
  expect(dataNoMes(2027, 2, 31)).toBe("2027-02-28");
  expect(mesRef("2026-11-15")).toBe("2026-11");
  expect(somarMeses("2026-12", 1)).toBe("2027-01");
  expect(somarMeses("2027-01", -2)).toBe("2026-11");
});
