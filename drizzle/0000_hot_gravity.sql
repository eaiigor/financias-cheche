CREATE TABLE `config` (
	`chave` text PRIMARY KEY NOT NULL,
	`valor` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `contas` (
	`id` text PRIMARY KEY NOT NULL,
	`instituicao` text NOT NULL,
	`origem` text NOT NULL,
	`tipo` text NOT NULL,
	`subtipo` text,
	`nome` text NOT NULL,
	`saldo` integer NOT NULL,
	`limite` integer,
	`limite_disponivel` integer,
	`dia_fechamento` integer,
	`dia_vencimento` integer,
	`atualizado_em` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `fixos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nome` text NOT NULL,
	`valor` integer NOT NULL,
	`dia_vencimento` integer,
	`ativo` integer DEFAULT true NOT NULL,
	`padrao_descricao` text
);
--> statement-breakpoint
CREATE TABLE `guardados` (
	`ciclo_inicio` text PRIMARY KEY NOT NULL,
	`valor` integer NOT NULL,
	`em` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `investimentos` (
	`id` text PRIMARY KEY NOT NULL,
	`nome` text NOT NULL,
	`tipo` text NOT NULL,
	`saldo` integer NOT NULL,
	`atualizado_em` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `pagamentos_fixos` (
	`fixo_id` integer NOT NULL,
	`ciclo_inicio` text NOT NULL,
	`pago_em` text NOT NULL,
	PRIMARY KEY(`fixo_id`, `ciclo_inicio`)
);
--> statement-breakpoint
CREATE TABLE `parcelados_manuais` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`descricao` text NOT NULL,
	`valor_parcela` integer NOT NULL,
	`total` integer NOT NULL,
	`primeira_fatura` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `regras_categoria` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`padrao` text NOT NULL,
	`categoria` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `sync_log` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`em` text NOT NULL,
	`ok` integer NOT NULL,
	`mensagem` text
);
--> statement-breakpoint
CREATE TABLE `transacoes` (
	`id` text PRIMARY KEY NOT NULL,
	`conta_id` text NOT NULL,
	`origem` text NOT NULL,
	`data` text NOT NULL,
	`descricao` text NOT NULL,
	`valor` integer NOT NULL,
	`categoria_pluggy` text,
	`categoria_manual` text,
	`parcela_atual` integer,
	`parcela_total` integer
);
--> statement-breakpoint
CREATE TABLE `vr_lancamentos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`data` text NOT NULL,
	`descricao` text NOT NULL,
	`valor` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `vr_saldos` (
	`ciclo_inicio` text PRIMARY KEY NOT NULL,
	`saldo_inicial` integer NOT NULL
);
