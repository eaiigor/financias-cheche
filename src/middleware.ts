import { NextResponse, type NextRequest } from "next/server";
import { NOME_COOKIE, sessaoValida } from "@/auth/sessao";
import { ehDemo } from "@/demo/modo";

export async function middleware(req: NextRequest) {
  if (ehDemo()) return NextResponse.next();
  const segredo = process.env.SESSAO_SEGREDO ?? "";
  if (segredo.length >= 32 && (await sessaoValida(req.cookies.get(NOME_COOKIE)?.value, segredo, Date.now()))) {
    return NextResponse.next();
  }
  return NextResponse.redirect(new URL("/login", req.url));
}

export const config = {
  matcher: ["/((?!login|manifest.webmanifest|icones/|_next/|favicon.ico|apple-touch-icon).*)"],
};
