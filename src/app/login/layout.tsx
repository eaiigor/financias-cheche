import { redirect } from "next/navigation";
import { ehDemo } from "@/demo/modo";

/** Na demo não há login: vai direto para o app. */
export default function LayoutLogin({ children }: { children: React.ReactNode }) {
  if (ehDemo()) redirect("/");
  return children;
}
