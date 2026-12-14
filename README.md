# Finanças a Dois

Aplicação web para acompanhar as finanças do casal. Base criada com Next.js, TypeScript, Tailwind CSS e shadcn/ui.

## Desenvolvimento

```bash
npm install
npm run dev
```

Acesse `http://localhost:3000`. Verificações: `npm run lint` e `npm run build`.

## Supabase

1. Copie `.env.example` para `.env.local`.
2. Preencha o URL do projeto e a chave **publishable** encontrados no painel do Supabase.
3. Nunca use uma chave `secret` ou `service_role` no frontend. O arquivo `.env.local` não deve ser commitado.

Os clientes SSR, login com TOTP, criação da casa, convites de membro, categorias padrão, inventário de contas e lançamentos manuais estão preparados. As migrações versionadas de casas, membros, auditoria, convites, categorias, contas e lançamentos ficam em `supabase/migrations/`; elas ainda precisam ser aplicadas ao projeto remoto com o Supabase CLI. Os testes de isolamento RLS ficam em `supabase/tests/` e rodam localmente com `npx supabase start` e `npx supabase test db` (Docker necessário).

O cadastro público e o login anônimo estão desligados na configuração local do Supabase. No projeto remoto, desative também **Allow new users to sign up** em Authentication → Settings; `supabase/config.toml` não altera essa configuração remota automaticamente.

A configuração local também encerra sessões após 30 minutos sem atividade e limita a 10 tentativas de cadastro/login por IP em cinco minutos. No Supabase remoto, configure **Inactivity timeout** em Authentication → Settings → Sessions e os limites em Authentication → Rate Limits; o controle de inatividade depende do plano do projeto. O login informa quando o Supabase bloqueia temporariamente novas tentativas.
