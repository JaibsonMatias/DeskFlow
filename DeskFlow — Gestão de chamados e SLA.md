# DeskFlow — Gestão de chamados e SLA

DeskFlow é um painel operacional para pequenas equipes acompanharem chamados, prazos e responsabilidades sem perder o histórico do atendimento. A interface foi pensada para a rotina de uma equipe de suporte: abrir uma solicitação, enxergar o risco de SLA, atualizar o status e deixar contexto para o próximo turno.

## O que está implementado

O produto possui painel com métricas operacionais e analytics de atendimento, criação de chamados, busca, filtros por status, prioridade e responsável, ordenação por prazo ou atualização recente, detalhe do chamado, atualização de status, prioridade e responsável e histórico cronológico de atividades. As análises mostram total de chamados, resolvidos, taxa de resolução, itens sem responsável e distribuições por status, prioridade e categoria. Os dados locais são persistidos em SQLite com Drizzle ORM. Para desenvolvimento local, uma identidade de teste é ativada automaticamente; essa autenticação é recusada em produção e não substitui a integração OAuth do ambiente original.

Os estados disponíveis são `new`, `in_progress`, `waiting` e `resolved`. As prioridades são `low`, `medium`, `high` e `critical`. O prazo de SLA é salvo como data e usado no resumo para destacar chamados próximos do vencimento e fora do prazo.

## Stack

- React 19, TypeScript e Vite;
- Express, tRPC 11 e TanStack Query;
- Drizzle ORM e SQLite (libSQL local);
- Zod para validação de entrada;
- Tailwind CSS, componentes locais e Lucide React;
- Vitest para testes;
- Recharts para os gráficos.

## Executar localmente no Windows

Requisitos: Node.js 20+ e pnpm 10.18+ via Corepack. Não é necessário instalar MySQL, Docker ou outro serviço de banco. No Windows, use `corepack pnpm` para não precisar criar atalhos em `C:\Program Files\nodejs`.

No PowerShell, na pasta do projeto, rode:

```powershell
corepack pnpm install
corepack pnpm db:migrate
corepack pnpm dev
```

Abra `http://localhost:3000`. A migração cria `deskflow.db` na pasta do projeto, e o usuário local de desenvolvimento é criado automaticamente. O health check público está em `/api/health`. Para usar outro arquivo de banco, configure `DATABASE_URL=file:./outro-arquivo.db` em `.env`.

## Qualidade

```powershell
corepack pnpm check
corepack pnpm test
corepack pnpm build
```

A suíte inclui testes dos procedimentos tRPC para autorização, validação de entrada, filtros, analytics, criação e atualização de chamados. Esses testes usam mocks e não precisam acessar o banco de dados.

O arquivo `deskflow.db` é local e ignorado pelo Git. A identidade automática é apenas para desenvolvimento e o servidor local fica vinculado a `127.0.0.1`; este scaffold não configura autenticação de produção.

## Arquitetura

`drizzle/schema.ts` define usuários, chamados e atividades. `db.ts` concentra consultas, resumo operacional e transações de criação/atualização. `routers.ts` expõe os procedimentos tRPC autenticados. `Home.tsx` reúne o fluxo principal do produto; `server/index.ts` serve a API e o frontend durante o desenvolvimento local.

## Próximos passos honestos

O próximo incremento natural é adicionar comentários escritos pelos agentes, paginação para filas muito grandes e uma tela própria de configurações da equipe. Esses itens ainda não fazem parte do produto entregue.

## Licença

O arquivo de licença não estava presente na cópia recebida.
