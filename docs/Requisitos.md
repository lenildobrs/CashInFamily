# Finanças do Casal — Documento de Requisitos

Versão 1.0 · Dezembro de 2026 · Produto pessoal de José e esposa

## 1. Visão do produto

App web instalável no celular (PWA) para o casal mapear todas as receitas, gastos, contas e dívidas, identificar os vilões do orçamento e montar o plano de compra do carro com base em números reais.

Objetivos principais:

- Saber exatamente quanto entra, quanto sai e quanto sobra por mês, por pessoa e no total do casal.
- Encontrar e cortar gastos que não trazem valor (assinaturas sem uso, tarifas, juros, vazamentos pequenos).
- Ter todas as contas bancárias inventariadas, sem saldo esquecido.
- Descobrir qual carro e qual parcela cabem no orçamento e em quanto tempo a compra fica viável.

Fora do escopo da versão 1: conexão automática com bancos via Open Finance (avaliar na fase 4 com agregadores como Pluggy ou Belvo), investimentos detalhados e declaração de imposto de renda.

## 2. Usuários e papéis

- **Casa:** grupo financeiro que reúne os dois. Todos os dados pertencem a uma casa.
- **Membro:** você e sua esposa, com acesso igual a tudo da casa.
- **Responsável:** cada lançamento indica de quem é: Você, Esposa ou Casal.

Fluxo de entrada: o primeiro usuário cria a conta e a casa; depois gera um convite (link com código de uso único e validade de 48 h) para o segundo membro entrar.

## 3. Stack e ferramentas

- **Planejamento e revisão:** Claude web (requisitos, modelo de dados, revisão de código e de regras de segurança).
- **Desenvolvimento:** Codex, trabalhando no repositório do GitHub com um arquivo AGENTS.md na raiz contendo as regras deste documento.
- **Frontend:** Next.js (App Router) com TypeScript, Tailwind CSS e shadcn/ui; PWA instalável; temas claro e escuro.
- **Backend e banco:** Supabase (Postgres, Auth, Row Level Security, Storage para arquivos de extrato, Edge Functions ou rotas do Next.js para processamento).
- **Hospedagem:** Vercel, com deploy automático a cada push na branch main e ambientes de preview para cada pull request.
- **Gráficos:** Recharts.
- **Validação:** Zod em todos os formulários e nas rotas do servidor.

## 4. Módulos

### 4.1 Painel (Dashboard)

- Renda do mês, gastos do mês, sobra e percentual da renda comprometido.
- Gastos por categoria e por responsável (gráficos).
- Comparação com o mês anterior.
- Saldo consolidado de todas as contas.
- Progresso da meta do carro.
- Cartões de alerta: vilões detectados, orçamento estourado, contas sem atualização, faturas a vencer.

### 4.2 Minhas contas

- Inventário de todas as contas do casal: banco, titular, tipo (corrente, poupança, pagamento, investimento), apelido.
- Saldo atual com data da última atualização.
- Alerta de conta esquecida: sem atualização há mais de 30 dias (configurável).
- Fechamento mensal guiado: uma vez por mês o app pede a conferência do saldo de cada conta.
- Sugestão de consolidação: contas com saldo baixo ou sem movimento por 90 dias viram candidatas a encerrar.
- Checklist de origem: lembrete para gerar o relatório de Contas e Relacionamentos no Registrato e consultar o Valores a Receber do Banco Central, ambos pelo gov.br.

### 4.3 Receitas

- Salário, extras, 13º, férias e outras entradas.
- Recorrência (mensal, anual ou única) e responsável.

### 4.4 Despesas

- Tipos: fixa (aluguel, luz, internet), recorrente (academia, assinaturas), variável (mercado, lazer, delivery).
- Campos: descrição, valor, data, categoria, conta ou cartão de pagamento, responsável, observação.
- Categorias padrão editáveis: Moradia, Contas fixas, Mercado, Transporte, Saúde, Academia, Assinaturas, Educação, Lazer, Delivery, Tarifas e juros, Financiamentos, Outros.

### 4.5 Cartões de crédito

- Cadastro com apelido, bandeira, 4 últimos dígitos, dia de fechamento e de vencimento, limite e anuidade.
- Fatura por mês calculada a partir das compras e do dia de fechamento.
- Compras parceladas geram automaticamente as parcelas futuras, que já reservam o orçamento dos próximos meses.

### 4.6 Financiamentos e dívidas

- Credor, valor original, saldo devedor, taxa de juros mensal, parcelas totais e restantes, sistema (Price ou SAC).
- Projeção de quitação e quanto falta pagar de juros.

### 4.7 Orçamento

- Limite mensal por categoria.
- Alertas ao atingir 80% e 100% do limite.

### 4.8 Caça-vilões

- **Detecção de recorrências:** mesmo estabelecimento (descrição normalizada), valor com variação de até 10% e intervalo entre 26 e 35 dias por pelo menos 2 ocorrências vira assinatura provável, para o casal confirmar ou descartar.
- **Revisão mensal de uso:** lista das assinaturas ativas para cada membro marcar uso ou não uso. Duas revisões seguidas como não uso geram alerta de cancelamento.
- **Custo por uso:** para itens como academia, o usuário registra a quantidade de usos no mês e o app calcula o custo de cada uso.
- **Duplicidades no casal:** mesmo serviço pago pelos dois membros, com sugestão de plano familiar ou duo.
- **Aumento de preço:** alerta quando uma recorrência sobe de valor em relação à média dos 3 meses anteriores.
- **Vazamentos:** soma mensal e anual de delivery, tarifas bancárias, anuidades, juros e multas.
- **Impacto na meta:** cada vilão mostra o custo anual e quantos meses ele atrasa a compra do carro.

### 4.9 Metas e plano do carro

- Meta com valor da entrada, aporte mensal planejado e data prevista, recalculada conforme os aportes reais.
- Simulador de financiamento: preço do carro, entrada, taxa mensal, prazo e sistema (Price ou SAC).
- Custo total de posse por mês: parcela, seguro, IPVA rateado, licenciamento, combustível estimado (km por mês, consumo e preço do litro) e manutenção.
- Regra de limite: o custo total mensal do carro não pode passar do menor valor entre o percentual da renda definido pelo casal (padrão 20%) e a sobra média dos últimos 3 meses.
- Resultado: se cabe ou não, preço máximo de carro que cabe, total pago de juros e comparação entre cenários (por exemplo, entrada maior ou prazo menor).

### 4.10 Importação de extratos

- Upload de arquivos OFX e CSV exportados pelos bancos.
- Pré-visualização antes de importar, com categoria sugerida por regras do casal (por exemplo, descrição contendo "IFOOD" vai para Delivery).
- Detecção de duplicados pelo identificador da transação no OFX ou pela combinação de data, valor e descrição.
- O arquivo enviado é apagado do Storage após o processamento.

### 4.11 Relatórios

- Mês a mês, por categoria, por responsável e evolução do saldo consolidado.
- Exportação em CSV para backup.

## 5. Modelo de dados (Supabase / Postgres)

Todas as tabelas têm id (uuid), household\_id, created\_at, updated\_at e created\_by, exceto onde indicado.

- **households:** name.
- **household\_members:** household\_id, user\_id, role (owner ou member), display\_name.
- **household\_invites:** household\_id, code\_hash, expires\_at, used\_at.
- **accounts:** owner\_member\_id, bank\_name, type, nickname, current\_balance, balance\_updated\_at, is\_active.
- **credit\_cards:** owner\_member\_id, nickname, brand, last4, closing\_day, due\_day, credit\_limit, annual\_fee.
- **categories:** name, kind (income ou expense), color, icon, is\_default.
- **transactions:** kind (income ou expense), amount, date, description, normalized\_description, category\_id, account\_id ou card\_id, responsible (member\_id ou casal), recurrence\_id, installment\_id, import\_batch\_id, external\_ref.
- **recurrences:** description, amount, frequency, next\_date, category\_id, responsible, is\_subscription, status (ativa, pausada, cancelada), detected\_automatically.
- **installment\_plans:** card\_id, description, total\_amount, installments\_count, first\_due\_month.
- **debts:** creditor, original\_amount, outstanding\_balance, monthly\_rate, total\_installments, remaining\_installments, system (price ou sac).
- **budgets:** category\_id, month, limit\_amount.
- **goals:** name, target\_amount, saved\_amount, monthly\_contribution, target\_date.
- **car\_scenarios:** price, down\_payment, monthly\_rate, months, system, insurance, ipva, fuel\_monthly, maintenance\_monthly, income\_limit\_pct.
- **subscription\_reviews:** recurrence\_id, member\_id, month, used (boolean), uses\_count.
- **import\_batches:** file\_name, source\_bank, status, rows\_imported, rows\_skipped.
- **categorization\_rules:** pattern, category\_id, priority.
- **audit\_log:** table\_name, record\_id, action, changed\_by, changed\_at, diff (jsonb).

Valores monetários sempre em numeric(12,2), nunca float.

## 6. Segurança

O app terá exatamente dois usuários e nenhum dado bancário sensível; cada item abaixo é um requisito, marcado como concluído quando implementado e testado. Nenhum sistema é 100% seguro, mas estas camadas cobrem os riscos mais prováveis: invasão das contas das ferramentas, falha de código e celular desbloqueado.

### 6.1 Acesso ao app

- [ ] Cadastro público desligado no Supabase logo após os dois membros criarem suas contas
- [ ] Verificação em duas etapas (TOTP) obrigatória para os dois membros
- [ ] Senha com no mínimo 12 caracteres
- [ ] CAPTCHA e limite de tentativas na tela de login
- [ ] Sessão expira após inatividade; reabrir o app exige reautenticação
- [ ] Botão "sair de todos os aparelhos" nas configurações
- [ ] Aviso por e-mail a cada login em aparelho novo
- [ ] Convite de membro com código de uso único e validade de 48 h

### 6.2 Contas das ferramentas

- [ ] Verificação em duas etapas ativa no e-mail, GitHub, Supabase, Vercel e OpenAI (Codex)
- [ ] Senhas únicas guardadas em gerenciador de senhas
- [ ] Repositório do GitHub privado
- [ ] Varredura de segredos e Dependabot ativados no GitHub

### 6.3 Banco de dados

- [ ] Row Level Security ativo em todas as tabelas, sem exceção
- [ ] Política padrão: só lê e escreve quem é membro da casa dona do registro (household\_id)
- [ ] Testes automáticos de RLS que tentam acessar dados com um usuário de outra casa e precisam falhar, rodando a cada deploy
- [ ] Security Advisor do Supabase sem alertas antes de cada entrega
- [ ] Toda mudança de banco em migração versionada na pasta supabase/migrations
- [ ] Gatilho de auditoria gravando criação, edição e exclusão em audit\_log
- [ ] Valores monetários em numeric(12,2)

### 6.4 Chaves e segredos

- [ ] Chave anon apenas no frontend; service\_role apenas em variáveis de ambiente do servidor na Vercel
- [ ] Arquivo .env no .gitignore; nenhum segredo no repositório
- [ ] O Codex nunca recebe a chave service\_role nem senhas de produção

### 6.5 Código e deploy

- [ ] Validação com Zod no cliente e no servidor; nenhum SQL montado com texto do usuário
- [ ] Toda mudança do Codex em login, banco ou upload revisada antes do merge
- [ ] Cabeçalhos de segurança configurados: Content-Security-Policy, HSTS, X-Frame-Options
- [ ] Deploys de preview da Vercel protegidos por senha
- [ ] HTTPS em tudo

### 6.6 Dados guardados

- [ ] Nenhuma senha de banco, número completo de cartão, CVV ou CPF armazenado
- [ ] Cartões apenas com apelido e 4 últimos dígitos
- [ ] Uploads só OFX e CSV, até 5 MB, em bucket privado, apagados após a importação
- [ ] Exportação completa em CSV para backup, além dos backups do Supabase

### 6.7 Aparelhos

- [ ] Bloqueio de tela com biometria ou PIN nos dois celulares
- [ ] Sistema e navegador dos celulares sempre atualizados

## 7. Telas

- Login, cadastro, verificação em duas etapas e aceite de convite.
- Painel.
- Lançamentos (lista com filtros por mês, categoria, responsável e conta) e formulário rápido de novo lançamento.
- Minhas contas e fechamento mensal.
- Cartões e faturas.
- Financiamentos e dívidas.
- Orçamento.
- Caça-vilões e revisão mensal de assinaturas.
- Metas e simulador do carro.
- Importar extrato.
- Relatórios.
- Configurações (casa, membros, categorias, regras de categorização, segurança, exportar dados).

Navegação no celular por barra inferior com Painel, Lançamentos, botão central de adicionar, Vilões e Mais.

## 8. Roadmap

- **Fase 1, fundação:** projeto Next.js, Supabase, autenticação com 2FA, casa e convite, RLS, categorias, contas, receitas e despesas manuais, painel básico, deploy na Vercel.
- **Fase 2, controle completo:** cartões com faturas e parcelamentos, recorrências, financiamentos, orçamento com alertas, fechamento mensal de contas.
- **Fase 3, inteligência:** importação OFX/CSV, regras de categorização, caça-vilões completo, simulador do carro com custo de posse e metas, relatórios.
- **Fase 4, evolução:** avaliar Open Finance via agregador, notificações push e assistente com IA para perguntas sobre os gastos.

## 9. Como trabalhar com o Codex

- Criar o AGENTS.md na raiz com: stack, convenções de código, as regras de segurança da seção 6 e a instrução de que toda tabela nova precisa de migração SQL com RLS.
- Pedir uma fase por vez, em tarefas pequenas (por exemplo: "criar migração das tabelas households, household\_members e household\_invites com RLS").
- Todas as mudanças de banco em migrações versionadas na pasta supabase/migrations.
- Antes de cada merge, revisar com o Claude web as políticas de RLS e qualquer código que lide com autenticação ou uploads.
- Testar o isolamento: criar uma segunda casa de teste e confirmar que ela não enxerga nenhum dado da casa principal.

## 10. Critérios de pronto da versão 1

- Os dois membros acessam a mesma casa com 2FA ativo.
- Todos os gastos de um mês completo lançados e categorizados.
- Todas as contas do relatório do Registrato cadastradas com saldo atualizado.
- Pelo menos uma revisão mensal de assinaturas concluída.
- Simulação do carro feita com dados reais, indicando preço máximo, parcela e data viável da compra.
