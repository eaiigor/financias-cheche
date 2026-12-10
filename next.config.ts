import type { NextConfig } from "next";

const config: NextConfig = {
  serverExternalPackages: ["better-sqlite3"],
  // As migrações são lidas do disco em tempo de execução; na Vercel elas precisam ir junto com o servidor.
  outputFileTracingIncludes: { "/**": ["./drizzle/**/*"] },
};

export default config;
