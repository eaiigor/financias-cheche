import { emDia, quandoFoi } from "@/lib/tempo";

const agora = new Date("2026-12-19T13:00:00Z"); // 10:00 em SP

test("mesmo dia vira 'hoje', dia anterior vira 'ontem', no fuso de SP", () => {
  expect(quandoFoi("2026-12-19T12:05:00Z", agora)).toBe("hoje, 09:05");
  expect(quandoFoi("2026-12-19T00:54:15Z", agora)).toBe("ontem, 21:54");
  expect(quandoFoi("2026-12-18T19:51:01Z", agora)).toBe("ontem, 16:51");
});

test("mais antigo mostra a data", () => {
  expect(quandoFoi("2026-12-16T15:30:00Z", agora)).toBe("16/12, 12:30");
});

test("dados do banco estão em dia até 26 h (a Pluggy lê uma vez por dia)", () => {
  expect(emDia("2026-12-18T19:51:00Z", agora)).toBe(true); // 17 h atrás
  expect(emDia("2026-12-18T10:00:00Z", agora)).toBe(false); // 27 h atrás
});
