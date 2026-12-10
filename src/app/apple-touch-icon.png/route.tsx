import { respostaIcone } from "@/ui/icone";

/** Alguns iPhones pedem este endereço direto, sem ler o <link>. */
export function GET() {
  return respostaIcone(180);
}
