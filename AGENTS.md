# AGENTS.md — Finanças do Casal

App web (PWA) de finanças para um casal. Dados financeiros pessoais: segurança vem antes de qualquer funcionalidade.

## Stack
- Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui
- Supabase: Postgres, Auth, Row Level Security, Storage
- Zod para validação, Recharts para gráficos
- Deploy na Vercel

## Idioma
- Interface, textos e mensagens de erro em português do Brasil.
- Código, nomes de variáveis, tabelas e commits em inglês.

## Regras de segurança (obrigatórias)
1. Toda tabela nova exige migração SQL em `supabase/migrations/` com RLS ativado e políticas explícitas. Nunca criar tabela sem RLS.
2. Política padrão: só lê/escreve quem é membro da casa dona do registro (`household_id`).
3. Nunca usar `service_role` no frontend. Ela só existe em variáveis de ambiente do servidor.
4. Nunca ler, pedir, imprimir ou commitar segredos. `.env*` fica no `.gitignore`.
5. Validar toda entrada com Zod, no cliente e no servidor. Nunca montar SQL com texto do usuário.
6. Não armazenar senha de banco, número completo de cartão, CVV ou CPF. Cartão: só apelido e 4 últimos dígitos.
7. Valores monetários sempre `numeric(12,2)`, nunca float.
8. Uploads: só OFX e CSV, até 5 MB, bucket privado, apagar o arquivo após importar.
9. Toda criação, edição e exclusão relevante grava em `audit_log` via gatilho no banco.
10. Cabeçalhos de segurança configurados (CSP, HSTS, X-Frame-Options).
11. Cadastro público fica desligado em produção: o app tem só dois usuários.

## Trabalho com o Codex
- Uma tarefa pequena por vez, seguindo as fases do documento de requisitos.
- Mudanças de banco só por migração versionada.
- Todo código de login, banco ou upload deve ser sinalizado para revisão humana antes do merge.
- Para cada tabela nova, adicionar teste que prova que um usuário de outra casa não enxerga nem altera os dados.
- Rodar lint, checagem de tipos e testes antes de concluir cada tarefa.

## Fase atual
Fase 1 (fundação): projeto Next.js, Supabase, login com verificação em duas etapas (TOTP), casa e convite de membro, RLS, categorias, contas, receitas e despesas manuais, painel básico.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Design (FinHome)
- Visual: fundo claro #fbfcf4, verde quase preto (--ink #0c2a0a), limão (--lime #bfe40f). Use sempre os tokens (bg-ink, bg-lime, bg-lime-soft, bg-surface, text-muted-foreground, text-positive, bg-destructive-soft). Não escreva cores em hexadecimal nas classes.
- Fontes: next/font/google (Plus Jakarta Sans e Anton). A CSP só aceita 'self', então não use <link> do Google Fonts. Títulos grandes: classe font-display.
- A CSP bloqueia o atributo style=. Não use style inline; use classes, variáveis CSS em classes ou SVG.
- Botões: use Button/buttonVariants (pílula). Principal = limão (default); secundário = dark ou outline. Altura mínima 48 px nos controles principais.
- Páginas internas usam <AppShell> (menu lateral no desktop, barra inferior no celular) fora do <Suspense>, e <ContentSkeleton /> como fallback, para a navegação aparecer na hora.
- Não mostre números inventados: só dados que existem no banco.
