import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Financias do Cheché",
    short_name: "Cheché",
    description: "Suas finanças, do seu jeito.",
    start_url: "/",
    display: "standalone",
    background_color: "#4d0c9c",
    theme_color: "#4d0c9c",
    icons: [
      { src: "/icones/192?v=2", sizes: "192x192", type: "image/png" },
      { src: "/icones/512?v=2", sizes: "512x512", type: "image/png" },
    ],
  };
}
