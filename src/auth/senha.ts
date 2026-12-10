import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export function gerarHash(senha: string): string {
  const sal = randomBytes(16);
  return `${sal.toString("hex")}:${scryptSync(senha, sal, 64).toString("hex")}`;
}

export function conferirSenha(senha: string, hash: string): boolean {
  const [salHex, hashHex] = hash.split(":");
  if (!salHex || !hashHex) return false;
  const esperado = Buffer.from(hashHex, "hex");
  const obtido = scryptSync(senha, Buffer.from(salHex, "hex"), esperado.length);
  return esperado.length > 0 && timingSafeEqual(esperado, obtido);
}
