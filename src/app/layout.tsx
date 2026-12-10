import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Financias do Cheché",
  description: "Suas finanças, do seu jeito.",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Cheché" },
  icons: { icon: "/icones/192?v=2", apple: "/icones/180?v=2" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#4d0c9c",
};

// Aplica o tema salvo antes da primeira pintura, para não piscar.
const scriptTema = `try{var t=localStorage.getItem("tema");if(t==="claro"||t==="escuro")document.documentElement.dataset.tema=t}catch(e){}`;

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: scriptTema }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
