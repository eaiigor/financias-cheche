import { ehDemo } from "@/demo/modo";
import { pegarDb } from "@/servidor/db";
import { montarPainel } from "@/servidor/painel";
import { App } from "@/ui/App";

export const dynamic = "force-dynamic";

export default async function Pagina() {
  return <App painelInicial={montarPainel(await pegarDb(), new Date())} demo={ehDemo()} />;
}
