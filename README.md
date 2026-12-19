# Financias do Cheché

Um app simples para eu saber, de verdade, para onde vai o meu dinheiro.

**[Abrir a demonstração →](https://financias.igorlima.dev)** (dados fictícios, pode mexer à vontade)

<p align="center">
  <img src="docs/imagens/pc-hoje.png" alt="Tela Hoje no computador" width="72%">
  &nbsp;
  <img src="docs/imagens/celular.png" alt="Tela Hoje no celular" width="22%">
</p>

## Por que eu fiz

Eu não sabia quanto gastava. O salário caía, eu pagava as contas, usava o cartão no dia a dia e, quando a fatura chegava, era sempre maior do que eu imaginava.

O app do banco mostrava uma lista enorme de compras, mas não respondia o que eu queria saber:

- Quanto vai sobrar depois que o salário cair e eu pagar as contas?
- Quanto da próxima fatura já está comprometido com parcelas?
- Este mês eu estou gastando mais do que o normal?

Já tinha tentado planilha, e durava duas semanas. O problema era depender de mim para anotar tudo.

Então fiz um app que busca as informações direto do banco, sozinho, e me mostra só o que importa. Eu não preciso digitar nada, só abrir e olhar.

## O que ele mostra

**Hoje.** Quanto tenho na conta, quanto está a fatura e quais contas do mês já foram pagas. A chave *"Com o salário do dia 20"* faz a conta de quanto vai sobrar depois do salário e das contas.

**Gastos.** Para onde foi o dinheiro em cada mês, separado por categoria. Dá para dar um nome a quem recebeu (o Pix para o dono do apartamento vira "Aluguel") e o app lembra disso nas próximas vezes.

<p align="center">
  <img src="docs/imagens/pc-gastos.png" alt="Tela Gastos no computador" width="80%">
</p>

**Meses.** As próximas faturas do cartão, já com as parcelas que vão cair. Tem um botão para simular uma compra parcelada antes de fazer, o que ajuda muito a decidir se dá para parcelar agora ou se é melhor esperar. Outro botão simula antecipar parcelas: dá para escolher uma ou mais compras e ver quanto entra na fatura aberta e quanto alivia as próximas.

Ele também compara o mês atual com o que eu costumo gastar e avisa quando passo do normal.

No celular ele funciona como um app instalado, e as abas trocam arrastando para o lado. No computador ganha um layout de sistema, com menu lateral, tabela com busca e atalhos de teclado.

## Como funciona

```
Itaú e Nubank  →  Open Finance (Pluggy)  →  app no meu PC  →  celular
```

1. Os bancos compartilham os dados pelo **Open Finance**, através do [Pluggy Passport](https://passport.pluggy.ai) (antigo Meu Pluggy). É só leitura: o app consegue ver, mas nunca movimenta dinheiro.
2. O app roda no meu computador e guarda tudo num banco **SQLite** local.
3. No celular eu abro como app. Fora de casa, acesso pelo [Tailscale](https://tailscale.com), sem deixar nada exposto na internet.

Os meus dados reais nunca saem do meu PC. A versão publicada é uma demonstração com uma vida financeira inventada.

## Tecnologias

- **Next.js 15** e **React 19**, com Server Actions
- **TypeScript**
- **SQLite** com **Drizzle**
- **Vitest** nos testes
- **Vercel** para a demonstração

As regras de negócio (quanto sobra, faturas, ritmo de gastos) ficam em `src/dominio`, separadas da interface e cobertas por testes.

## Rodar na sua máquina

### Só para ver

O modo demonstração não pede conta em banco nem senha:

```bash
npm install
DEMO=1 npm run build
DEMO=1 npm run start
```

Abre em `http://localhost:3000`. No Windows, rode no Git Bash (ou use `set DEMO=1` no cmd).

Por trás, `src/demo/fonte.ts` faz o papel do banco e gera uns sete meses de movimentações fictícias. Elas passam pelas mesmas regras e telas do app real. O que você mudar na demo volta ao normal em 30 minutos.

### Com os seus dados

<details>
<summary>Passo a passo</summary>

1. `npm install`
2. Crie o `.env` a partir do `.env.example` com as credenciais da sua aplicação no [dashboard da Pluggy](https://dashboard.pluggy.ai). O script `npx tsx scripts/importar-credenciais.ts` lê um `credenciais.txt` e monta o `.env` sem mostrar os valores.
3. Em **Demo → Connect Account → MeuPluggy**, conecte os seus bancos e coloque os IDs em `PLUGGY_ITEM_ID` (um por banco, separados por vírgula).
4. Defina a senha do app: `npm run definir-senha -- <sua senha>` (só o hash vai para o `.env`).
5. `npm run build` e `npm run start`.

No Windows, o `Abrir Financias.cmd` faz tudo isso com dois cliques: instala, refaz o build quando o código muda, abre o navegador e desliga o app quando você fecha a janela.

O app sincroniza sozinho ao abrir (se a última atualização tiver mais de 1 hora). O botão ↻ ou `npm run sync` forçam na hora.

</details>

## Privacidade no código

Como o repositório é público, existe uma trava antes de cada commit: se aparecer algum nome ou valor real, o commit é bloqueado. A lista do que procurar fica em `.privado/termos.txt`, que não vai para o git.

Para ativar num clone novo:

```bash
git config core.hooksPath .githooks
```

## Testes

```bash
npm test
```
