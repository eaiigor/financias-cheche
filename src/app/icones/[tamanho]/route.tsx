import { respostaIcone } from "@/ui/icone";

const TAMANHOS = new Set([180, 192, 512]);

export async function GET(_req: Request, { params }: { params: Promise<{ tamanho: string }> }) {
  const tamanho = Number((await params).tamanho);
  if (!TAMANHOS.has(tamanho)) return new Response("Not found", { status: 404 });
  return respostaIcone(tamanho);
}
