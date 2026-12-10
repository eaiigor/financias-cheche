import type { Centavos } from "@/dominio/tipos";

const comCentavos = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const semCentavos = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

export function formatarBRL(c: Centavos, opts: { semCentavos?: boolean } = {}): string {
  const texto = opts.semCentavos ? semCentavos.format(Math.trunc(c / 100)) : comCentavos.format(c / 100);
  return texto.replace(/\u00a0/g, " ").replace(/^-\s?R\$/, "-R$").replace("R$ -", "-R$ ");
}

/** Converte "1.300,00", "1300" ou "R$ 19,9" em centavos; null se inválido ou negativo. */
export function lerReais(texto: string): Centavos | null {
  const limpo = texto.replace(/R\$|\s/g, "");
  if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/.test(limpo)) return null;
  const [inteiro, decimal = ""] = limpo.replace(/\./g, "").split(",");
  return Number(inteiro) * 100 + Number(decimal.padEnd(2, "0"));
}
