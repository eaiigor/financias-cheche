import { z } from "zod";

const opcional = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() !== "" ? v.trim() : null));

const esquema = z.object({
  PLUGGY_CLIENT_ID: z.string().min(1),
  PLUGGY_CLIENT_SECRET: z.string().min(1),
  PLUGGY_ITEM_ID: opcional,
  SESSAO_SEGREDO: z.string().min(32),
  SENHA_HASH: opcional,
  DB_PATH: opcional.transform((v) => v ?? "data/financas.db"),
  PORTA: opcional.transform((v) => (v ? Number(v) : 3000)),
});

/** O Meu Pluggy cria um item por banco conectado; PLUGGY_ITEM_ID aceita vários, separados por vírgula. */
export type Env = z.output<typeof esquema> & { PLUGGY_ITEM_IDS: string[] };

export function lerEnv(fonte: Record<string, string | undefined> = process.env): Env {
  const r = esquema.safeParse(fonte);
  if (!r.success) {
    // Só os nomes dos campos: os valores podem ser segredos.
    const campos = [...new Set(r.error.issues.map((i) => i.path.join(".")))];
    throw new Error(`Variáveis de ambiente inválidas ou ausentes: ${campos.join(", ")}`);
  }
  const ids = (r.data.PLUGGY_ITEM_ID ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return { ...r.data, PLUGGY_ITEM_IDS: ids };
}
