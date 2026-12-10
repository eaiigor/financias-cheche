import { ImageResponse } from "next/og";
import { IconeSvg } from "./Logo";

/** PNG quadrado e opaco (o iPhone arredonda os cantos sozinho). */
export function respostaIcone(tamanho: number) {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#4d0c9c" }}>
        <IconeSvg tamanho={tamanho} />
      </div>
    ),
    { width: tamanho, height: tamanho, headers: { "Cache-Control": "public, max-age=86400" } },
  );
}
