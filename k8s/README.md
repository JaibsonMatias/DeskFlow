# DeskFlow no Kubernetes local (k3d)

Este overlay é exclusivo para desenvolvimento local. O DeskFlow compartilha o cluster k3d `loja-roupas-local` com o backend e o dashboard da loja, mantendo seus recursos isolados no namespace `deskflow-local`. Ele não representa uma configuração de produção: a autenticação OAuth de produção ainda precisa ser implementada e validada antes de qualquer publicação externa.

## Requisitos

- Docker em execução
- k3d
- kubectl
- Recursos locais suficientes para um nó de servidor e um agente

## Subir o ambiente

Na raiz do repositório:

```sh
sh scripts/k3d-up.sh
kubectl port-forward -n deskflow-local svc/deskflow 3001:3000
```

Acesse `http://localhost:3001`. A autenticação local de desenvolvimento é habilitada somente no namespace isolado e o Service é ClusterIP; não crie Ingress, LoadBalancer ou NodePort para este overlay.

## Verificações e monitoramento

```sh
kubectl get pods,svc,pvc -n deskflow-local
kubectl describe pod -n deskflow-local -l app.kubernetes.io/name=deskflow
kubectl logs -n deskflow-local deployment/deskflow --tail=200
kubectl get pods -o wide -n deskflow-local
# Opcional: requer Metrics Server instalado no cluster.
kubectl top pod -n deskflow-local
kubectl get events -n deskflow-local --sort-by=.lastTimestamp
kubectl port-forward -n deskflow-local svc/deskflow 3001:3000
```

- `/api/health`: liveness da aplicação.
- `/api/ready`: readiness com consulta ao banco.
- `/api/metrics`: métricas Prometheus básicas do processo e total de requisições, sem labels com URL, usuário ou dados pessoais.

## Persistência e escalabilidade

O banco atual usa SQLite/libSQL em arquivo. Por isso, o Deployment permanece com uma réplica e PVC `ReadWriteOnce`; não aumente réplicas nem habilite HPA enquanto o banco for local. Para escalar horizontalmente, primeiro migre para um banco externo compatível, revise concorrência/migrações e execute testes de carga. A API da loja já utiliza PostgreSQL e tem estratégia de persistência distinta.

## Segurança

O Pod não recebe token de ServiceAccount, executa como usuário não-root, usa seccomp RuntimeDefault, remove capabilities e impede privilege escalation. A NetworkPolicy restringe entrada a Pods do namespace local. Não há credenciais reais no manifesto. Não reutilize `LOCAL_DEV_AUTH=true` em produção.

## Remover o cluster

Para remover somente o DeskFlow sem afetar a loja de roupas, apague apenas seu namespace. Isso também remove o PVC e os dados locais do DeskFlow:

```sh
kubectl delete namespace deskflow-local
```

Para remover o cluster compartilhado inteiro (incluindo API, PostgreSQL e dashboard da loja), use `k3d cluster delete loja-roupas-local` somente quando desejar apagar todos esses ambientes. Os manifests não provisionam infraestrutura paga nem publicam imagens em registry.
