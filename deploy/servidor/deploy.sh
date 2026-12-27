#!/usr/bin/env bash
# Sobe uma versão do Virgílio. Se ela não ficar saudável, volta para a anterior.
#   ./deploy.sh VERSAO
set -euo pipefail
cd "$(dirname "$0")"

nova="${1:-}"
if [[ ! "$nova" =~ ^[A-Za-z0-9_][A-Za-z0-9_.-]{0,127}$ ]]; then
  echo "Uso: ./deploy.sh VERSAO" >&2
  exit 2
fi
if [[ ! -f virgilio.env ]]; then
  echo "Falta o arquivo virgilio.env. Copie o virgilio.env.exemplo." >&2
  exit 2
fi

subir() {
  export VIRGILIO_TAG="$1"
  docker compose pull --quiet virgilio && docker compose up --detach --wait --wait-timeout 120
}

anterior="$(cat .versao 2>/dev/null || true)"
echo "Subindo $nova (no ar: ${anterior:-nada})"
if subir "$nova"; then
  echo "$nova" > .versao
  echo "Pronto: $nova está no ar."
  exit 0
fi

echo "A versão $nova falhou." >&2
VIRGILIO_TAG="$nova" docker compose logs --tail 30 virgilio >&2 || true
if [[ -n "$anterior" && "$anterior" != "$nova" ]]; then
  echo "Voltando para $anterior" >&2
  subir "$anterior" && echo "$anterior voltou ao ar." >&2 || echo "A volta também falhou. Veja o servidor." >&2
fi
exit 1
