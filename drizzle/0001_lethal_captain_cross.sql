CREATE TABLE `apelidos` (
	`chave` text PRIMARY KEY NOT NULL,
	`nome` text NOT NULL,
	`categoria` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `faturas` (
	`id` text PRIMARY KEY NOT NULL,
	`vence` text NOT NULL,
	`fecha` text,
	`total` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `marcas` (
	`transacao_id` text PRIMARY KEY NOT NULL,
	`tipo` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `simulacoes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nome` text NOT NULL,
	`total` integer NOT NULL,
	`parcelas` integer NOT NULL,
	`criada_em` text NOT NULL
);
--> statement-breakpoint
INSERT OR IGNORE INTO `marcas` (`transacao_id`, `tipo`) SELECT `id`, 'nao_gasto' FROM `transacoes` WHERE `categoria_manual` = 'Não é gasto';
--> statement-breakpoint
DELETE FROM `config` WHERE `chave` NOT IN ('consentExpiraEm');
