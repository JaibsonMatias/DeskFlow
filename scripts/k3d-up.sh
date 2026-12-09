#!/usr/bin/env sh
set -eu

CLUSTER_NAME="${K3D_CLUSTER_NAME:-loja-roupas-local}"
IMAGE_NAME="${DESKFLOW_IMAGE:-deskflow:local}"

for command in k3d docker kubectl; do
  if ! command -v "$command" >/dev/null 2>&1; then
    echo "Required command not found: $command" >&2
    exit 1
  fi
done

if ! k3d cluster list | awk 'NR > 1 {print $1}' | grep -Fxq "$CLUSTER_NAME"; then
  k3d cluster create "$CLUSTER_NAME" --agents 1 --wait
fi

kubectl config use-context "k3d-$CLUSTER_NAME"
docker build -f Dockerfile.k3d -t "$IMAGE_NAME" .
k3d image import "$IMAGE_NAME" --cluster "$CLUSTER_NAME"
kubectl apply -k k8s/overlays/k3d-dev
kubectl rollout status deployment/deskflow -n deskflow-local --timeout=180s

printf '\nDeskFlow is ready. In another terminal run:\n'
printf 'kubectl port-forward -n deskflow-local svc/deskflow 3001:3000\n'
printf 'Then open http://localhost:3001\n'
