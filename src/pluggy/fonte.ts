// Cliente REST mínimo da Pluggy (somente leitura). Não usamos o pluggy-sdk porque ele exige Node ≥ 22.
import type { Env } from "@/lib/env";

const API = "https://api.pluggy.ai";

export interface PluggyConta {
  id: string;
  itemId: string;
  type: "BANK" | "CREDIT";
  subtype: string | null;
  name: string;
  marketingName: string | null;
  balance: number;
  creditData: {
    creditLimit: number | null;
    availableCreditLimit: number | null;
    balanceCloseDate: string | null;
    balanceDueDate: string | null;
  } | null;
}

export interface PluggyTransacao {
  id: string;
  date: string;
  description: string;
  amount: number;
  type: "DEBIT" | "CREDIT";
  category: string | null;
  creditCardMetadata: { installmentNumber?: number | null; totalInstallments?: number | null } | null;
}

export interface PluggyFatura {
  id: string;
  dueDate: string;
  billClosingDate: string | null;
  totalAmount: number;
}

export interface FontePluggy {
  /** bancoAtualizadoEm: por item, quando a Pluggy buscou os dados no banco pela última vez. */
  item(): Promise<{ status: string; consentExpiraEm: string | null; bancoAtualizadoEm: Record<string, string | null> }>;
  contas(): Promise<PluggyConta[]>;
  transacoes(contaId: string, desde: string): Promise<PluggyTransacao[]>;
  faturas(contaId: string): Promise<PluggyFatura[]>;
}

export function criarFontePluggy(env: Env): FontePluggy {
  const itemIds = env.PLUGGY_ITEM_IDS;
  if (itemIds.length === 0) throw new Error("Falta o PLUGGY_ITEM_ID no .env");

  let apiKey: string | null = null;

  async function autenticar(): Promise<string> {
    const r = await fetch(`${API}/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clientId: env.PLUGGY_CLIENT_ID, clientSecret: env.PLUGGY_CLIENT_SECRET }),
    });
    if (!r.ok) throw new Error(`Pluggy recusou a autenticação (HTTP ${r.status})`);
    return ((await r.json()) as { apiKey: string }).apiKey;
  }

  async function get<T>(caminho: string): Promise<T> {
    apiKey ??= await autenticar();
    const r = await fetch(`${API}${caminho}`, { headers: { "X-API-KEY": apiKey } });
    if (!r.ok) throw new Error(`Pluggy respondeu HTTP ${r.status} em ${caminho.split("?")[0]}`);
    return (await r.json()) as T;
  }

  return {
    async item() {
      const itens = [];
      const bancoAtualizadoEm: Record<string, string | null> = {};
      for (const id of itemIds) {
        const i = await get<{ status: string; consentExpiresAt?: string | null; lastUpdatedAt?: string | null }>(`/items/${id}`);
        itens.push(i);
        bancoAtualizadoEm[id] = i.lastUpdatedAt ?? null;
      }
      // Status pior primeiro; o consentimento que vence antes é o que importa avisar.
      const naoAtualizado = itens.find((i) => i.status !== "UPDATED");
      const expiracoes = itens.map((i) => i.consentExpiresAt?.slice(0, 10)).filter((d): d is string => !!d).sort();
      return { status: naoAtualizado?.status ?? "UPDATED", consentExpiraEm: expiracoes[0] ?? null, bancoAtualizadoEm };
    },
    async contas() {
      const todas: PluggyConta[] = [];
      for (const id of itemIds) todas.push(...(await get<{ results: PluggyConta[] }>(`/accounts?itemId=${id}`)).results);
      return todas;
    },
    async transacoes(contaId, desde) {
      // A v1 (/transactions?page=) foi desativada (HTTP 410). Na v2 o "next" é a query da próxima página.
      const todas: PluggyTransacao[] = [];
      let caminho: string | null = `/v2/transactions?accountId=${contaId}&dateFrom=${desde}`;
      while (caminho) {
        const r: { results: PluggyTransacao[]; next: string | null } = await get(caminho);
        todas.push(...r.results);
        caminho = r.next ? `/v2/transactions${r.next}` : null;
      }
      return todas;
    },
    async faturas(contaId) {
      const r = await get<{ results: PluggyFatura[] }>(`/bills?accountId=${contaId}`);
      return r.results.map((b) => ({ id: b.id, dueDate: b.dueDate, billClosingDate: b.billClosingDate ?? null, totalAmount: b.totalAmount }));
    },
  };
}
