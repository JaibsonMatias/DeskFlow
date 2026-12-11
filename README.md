# DeskFlow — Gestão de chamados e SLA

[![Validação Kubernetes](https://github.com/JaibsonMatias/DeskFlow/actions/workflows/kubernetes-validation.yml/badge.svg)](https://github.com/JaibsonMatias/DeskFlow/actions/workflows/kubernetes-validation.yml) [![CodeQL](https://github.com/JaibsonMatias/DeskFlow/actions/workflows/codeql.yml/badge.svg)](https://github.com/JaibsonMatias/DeskFlow/actions/workflows/codeql.yml) [![Performance Monitor](https://github.com/JaibsonMatias/DeskFlow/actions/workflows/performance-monitor.yml/badge.svg)](https://github.com/JaibsonMatias/DeskFlow/actions/workflows/performance-monitor.yml) [![Dependency audit](https://github.com/JaibsonMatias/DeskFlow/actions/workflows/dependency-audit.yml/badge.svg)](https://github.com/JaibsonMatias/DeskFlow/actions/workflows/dependency-audit.yml) [![Repository audit](https://github.com/JaibsonMatias/DeskFlow/actions/workflows/repository-audit.yml/badge.svg)](https://github.com/JaibsonMatias/DeskFlow/actions/workflows/repository-audit.yml)

DeskFlow é uma aplicação web para organizar o atendimento de equipes de suporte. O fluxo central cobre abertura e triagem de chamados, acompanhamento de prioridade e responsável, prazos de SLA e histórico das alterações.

> **Estado do projeto:** aplicação em desenvolvimento, com ambiente local e validações automatizadas. A autenticação OAuth de produção ainda não está configurada; não implante o serviço em produção até concluir essa integração.

## Funcionalidades

- Painel operacional com métricas e gráficos de atendimento.
- Cadastro, consulta, busca e filtros de chamados por status, prioridade e responsável.
- Atualização de status, prioridade e responsável.
- Histórico cronológico de atividades por chamado.
- Indicadores de resolução, chamados sem responsável e situação de SLA.
- Persistência local com SQLite e Drizzle ORM.
- API tipada com tRPC e validação de entrada com Zod.

### Fluxo de atendimento

Os estados disponíveis são `new`, `in_progress`, `waiting` e `resolved`. As prioridades são `low`, `medium`, `high` e `critical`. O prazo de SLA é armazenado como data e utilizado para sinalizar chamados próximos do vencimento ou fora do prazo.

## Tecnologias

| Camada | Tecnologias |
| --- | --- |
| Interface | React 19, TypeScript, Vite, Tailwind CSS |
| API | Node.js, Express, tRPC 11 |
| Dados | SQLite/libSQL, Drizzle ORM |
| Validação | Zod |
| Visualização | Recharts |
| Testes | Vitest |
| Container e orquestração local | Docker, Kubernetes, k3d, Kustomize |

## Executar localmente

Requisitos: Node.js 20 ou superior e pnpm 10.18. O projeto utiliza SQLite local e não exige um banco externo para o fluxo básico de desenvolvimento.

```bash
corepack pnpm install
corepack pnpm db:migrate
corepack pnpm dev
```

Acesse [http://localhost:3000](http://localhost:3000). A configuração local cria uma identidade de desenvolvimento para facilitar a execução. Essa identidade não é um mecanismo de autenticação de produção.

## Qualidade e build

```bash
corepack pnpm check
corepack pnpm test
corepack pnpm build
```

Os comandos verificam tipos, executam a suíte automatizada e geram o build de produção do frontend. O CI também executa validações do repositório e monitoramento de desempenho.

## Kubernetes local com k3d

O repositório contém manifests Kustomize para um ambiente local k3d, com Deployment, Service, PVC, NetworkPolicy, probes de saúde, limites de recursos e contexto Kubernetes selecionado explicitamente.

Requisitos adicionais: Docker, k3d e kubectl.

```bash
sh scripts/k3d-up.sh
kubectl port-forward -n deskflow-local svc/deskflow 3001:3000
```

Depois, acesse [http://localhost:3001](http://localhost:3001). O DeskFlow compartilha o cluster k3d `loja-roupas-local` com o backend e o dashboard da loja, mas permanece isolado no namespace `deskflow-local`. O ambiente local expõe endpoints de diagnóstico:

- `GET /api/health` — liveness.
- `GET /api/ready` — readiness com verificação do banco.
- `GET /api/metrics` — métricas Prometheus básicas.

O banco SQLite é mantido em volume persistente e o Deployment permanece com uma réplica. Escala horizontal e HPA não são habilitados enquanto o armazenamento continuar baseado em SQLite, que não é apropriado para múltiplas réplicas concorrentes neste desenho.

## Segurança e limitações conhecidas

- O container executa como usuário não-root, com capabilities removidas, sem elevação de privilégios e com seccomp `RuntimeDefault`.
- O overlay local não cria Ingress nem LoadBalancer.
- A autenticação de desenvolvimento fica restrita ao ambiente local.
- O servidor bloqueia explicitamente `NODE_ENV=production` enquanto a autenticação OAuth de produção não estiver implementada.
- Nenhum cluster cloud ou serviço pago é provisionado por este repositório.

## Organização do código

- `Home.tsx`: fluxo principal da interface.
- `server/index.ts`: servidor Express, endpoints de saúde e integração tRPC.
- `routers.ts`: procedimentos da API.
- `db.ts` e `drizzle/schema.ts`: acesso a dados e modelo persistido.
- `scripts/migrate.ts`: execução das migrações.
- `k8s/`: manifests base e overlay k3d.
- `.github/workflows/`: verificações automatizadas.

## Roadmap técnico

1. Implementar e testar OAuth de produção antes de qualquer deploy público.
2. Definir banco de dados compartilhado antes de habilitar múltiplas réplicas.
3. Ampliar métricas de negócio, tracing e alertas.
4. Expandir testes de integração para persistência e fluxos completos de atendimento.

## Segurança e contribuição

- Consulte [SECURITY.md](SECURITY.md) para reporte responsável de vulnerabilidades.
- Consulte [CONTRIBUTING.md](CONTRIBUTING.md) para ambiente de desenvolvimento, testes e fluxo de Pull Request.
- O CI executa auditoria de alterações e análise estática CodeQL para JavaScript/TypeScript.
