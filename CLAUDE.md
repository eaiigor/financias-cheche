# Financias do Cheché

App pessoal de finanças (PWA). Busca saldo, cartão e faturas do Itaú e do Nubank pelo Open Finance (Pluggy) e responde "cabe no meu mês?". Responder sempre em português do Brasil, com texto natural e curto.

- Repositório **público** (`eaiigor/financias-cheche`): nada de dado real no código, nos testes ou nos commits.
- Demo pública: https://financias.igorlima.dev (Vercel, `DEMO=1`, dados fictícios de `src/demo/fonte.ts`).
- O app real roda no PC do Igor (porta 3000, acesso pela rede de casa e pelo Tailscale). **Ele mesmo inicia e reinicia esse servidor**; nunca derrubar processos que eu não iniciei.

## Regras de produto (já decididas)

- **Mostrar o que vem da Pluggy, sem adivinhar.** Nada de inferir coisas que o banco não informa (ex.: antecipação de parcelas que a Pluggy ainda lista). Se o dado está estranho, investigar e explicar, não "corrigir" com palpite.
- Acesso aos bancos é **só leitura**. O app nunca movimenta dinheiro.
- Pagamento adiantado do cartão abate **só a fatura aberta**; as seguintes seguem as parcelas que o banco lista.
- Simulações (compra e antecipação) aparecem só na aba Meses. Não mudam a tela Hoje nem o "Com o salário".
- A sincronização apaga transações que sumiram da Pluggy (só se a conta voltou com alguma transação; lista vazia não apaga nada).

## Como o código está dividido

| Pasta | O quê |
|---|---|
| `src/dominio` | Regras puras e testadas: `cartao.ts` (faturas, parcelas, adiantado, simulações), `salario.ts`, `contasDoMes.ts`, `mes.ts`, `regras.ts` (categorias e apelidos) |
| `src/pluggy` | Cliente da API (`fonte.ts`) e conversão para o formato do app (`mapear.ts`) |
| `src/sync` | `sincronizar.ts`: Pluggy → SQLite |
| `src/db` | Drizzle + better-sqlite3. `repositorio.ts` tem todo acesso ao banco; config chave/valor guarda coisas pequenas (ex.: `antecipacoesSimuladas`, `bancoAtualizadoEm:<banco>`) |
| `src/servidor` | `painel.ts` monta tudo que a tela usa; `acoes.ts` são as Server Actions (validam entrada e sessão); `operacoes.ts` a lógica delas, testável |
| `src/ui` | Telas: `Hoje`, `Gastos`, `Meses`, folhas (`Folha*.tsx`), `Desktop` (layout de PC), `Bancos` (etiquetas com a hora da leitura de cada banco) |
| `src/demo` | Fonte fictícia usada com `DEMO=1` |
| `tests/` | Vitest, espelha `src/` |

Valores em **centavos** (inteiros) em todo o domínio. Datas como `YYYY-MM-DD`, fuso de São Paulo.

## Pluggy (o que já sei)

- Os bancos são conectados pelo **Pluggy Passport** (antigo Meu Pluggy). A Pluggy lê cada banco **uma vez por dia**; o botão Atualizar do app só copia o que ela já tem.
- Itens do Passport **não aceitam atualização pela API** (`PATCH /items` → 400). Atualizar na hora só pelo site: passport.pluggy.ai → Carteira → banco → Atualizar. As etiquetas dos bancos no app levam para lá (desligado na demo).
- Não existe endpoint para listar itens; os IDs ficam em `PLUGGY_ITEM_ID` (separados por vírgula).

## Comandos (Windows, Git Bash)

```bash
export PATH="/c/Program Files/nodejs:$PATH"     # Node 24 não está no PATH do Bash
npx tsc --noEmit -p .                            # tipos
npx vitest run                                   # testes
node node_modules/next/dist/bin/next build       # build
DEMO=1 node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3100   # prévia da demo (porta 3100, não a 3000)
```

Script avulso com os aliases do projeto: arquivo temporário na raiz e
`node --env-file=.env node_modules/tsx/dist/cli.mjs --tsconfig tsconfig.json ./_tmp.ts` (apagar depois).

## Cuidados

- **Nunca** ler ou mostrar `.env`, `.env.*` ou `credenciais.txt`. Não digitar senha, CPF ou código de verificação pelo Igor.
- Conferências com dados reais: sempre numa **cópia** do banco (`db.backup()` do better-sqlite3 para a pasta temporária), nunca no `data/` original. Apagar a cópia no fim.
- Não publicar `app-financas.md`, `docs/superpowers/`, `.privado/`, `data/` (já estão no `.gitignore`).
- Trava de privacidade no pre-commit (`.githooks/pre-commit`); `node scripts/verificar-privacidade.mjs --tudo` varre tudo. Num clone novo: `git config core.hooksPath .githooks`.
- Commits: Conventional Commits em português, **sem `Co-Authored-By`**. Só commitar e dar push quando ele pedir.
- Fluxo: trabalhar na `release` → push → merge na `main` → push → voltar para a `release`. O push na `main` publica a demo sozinho na Vercel; conferir o site depois. Nunca rodar `vercel deploy` desta pasta.
- Funcionalidade nova: testes antes (TDD), depois conferir na demo pelo navegador (PC 1440px e celular 390px).
