# Financias do Cheché

App de finanças pessoais que junta a conta e o cartão (Itaú + Nubank, via [Meu Pluggy](https://meu.pluggy.ai)) e responde às perguntas do dia a dia: quanto tenho agora, quanto vai ficar depois do salário, quanto vem de fatura nos próximos meses e para onde foi o dinheiro.

**▶ Demonstração ao vivo (dados fictícios): https://financias.igorlima.dev**

- **Hoje**: saldo, fatura aberta, limite, ritmo de gastos do mês e as contas fixas (pagas, parciais e pendentes). A chave **Com o salário do dia 20** mostra o balancete depois da 2ª parte do salário.
- **Gastos**: categorias do mês e as movimentações. Dar um nome a um destinatário (o Pix do dono do apartamento → Aluguel) vale para todas as movimentações dele; dá para marcar **Fora do comum** ou **Não é gasto**.
- **Meses**: próximas faturas com as parcelas já previstas, **Simular compra** parcelada e o histórico de entrou × saiu.
- **Celular**: PWA com abas que deslizam com o dedo. **PC**: layout de sistema, com menu lateral, tabela com busca e atalhos (`1` `2` `3` e `R`).

Somente leitura: o app nunca movimenta dinheiro.

## Stack

Next.js 15 (App Router, Server Actions) · React 19 · TypeScript · SQLite (better-sqlite3 + Drizzle) · Vitest.

As regras de negócio ficam em `src/dominio` (funções puras e testadas); `src/servidor` monta o painel; `src/pluggy` fala com a API e `src/sync` grava no banco.

## Modo demonstração

Com `DEMO=1`, o app não pede login nem fala com a Pluggy: `src/demo/fonte.ts` faz o papel da Pluggy e gera ~7 meses de uma vida financeira fictícia (sempre a mesma para o mesmo dia). Esses dados passam pela mesma sincronização, regras e telas do app real. O banco fica em memória e volta ao estado original a cada 30 minutos.

```
DEMO=1 npm run build
DEMO=1 npm run start
```

É assim que a versão pública roda na Vercel.

## Rodar com os seus dados

1. `npm install`
2. Credenciais: `npx tsx scripts/importar-credenciais.ts` lê o `credenciais.txt` e cria o `.env` (sem mostrar os valores). Depois disso o `credenciais.txt` pode ser apagado.
3. Falta o `PLUGGY_ITEM_ID`: em https://dashboard.pluggy.ai → sua aplicação → **Demo** → **Connect Account** → conector **MeuPluggy** → autorizar. O Meu Pluggy cria **um item por banco**: com dois bancos, coloque os dois IDs separados por vírgula (`PLUGGY_ITEM_ID=id-1,id-2`).
4. Senha do app: `npm run definir-senha -- <sua senha>` (grava só o hash no `.env`).
5. `npm run build` e `npm run start`. O app fica em `http://localhost:3000`.

No Windows, o `Abrir Financias.cmd` faz tudo isso: instala, refaz o build quando o código muda, abre o navegador e desliga o app quando a janela é fechada.

Os dados reais ficam só na máquina (`data/`, `.env`), fora do git. Para acessar de fora de casa sem expor o app na internet, use o [Tailscale](https://tailscale.com).

### Atualização dos dados

- Ao abrir o app, ele sincroniza com a Pluggy se a última atualização tem mais de 1 hora. Se a Pluggy demorar, abre com os dados salvos em até ~6 s.
- O botão ↻ força uma atualização; `npm run sync` faz o mesmo pelo terminal.

## Privacidade no git

Um gancho de pre-commit (`.githooks/pre-commit`) bloqueia o commit se aparecer algum termo listado em `.privado/termos.txt` (nomes e valores reais; o arquivo é ignorado pelo git). Para ativar num clone novo:

```
git config core.hooksPath .githooks
```

`node scripts/verificar-privacidade.mjs --tudo` confere o repositório inteiro.

## Testes

`npm test`
