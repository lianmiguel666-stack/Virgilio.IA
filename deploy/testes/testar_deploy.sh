#!/usr/bin/env bash
# Testa o deploy.sh com um docker de mentira: a imagem "quebrada" nunca fica saudável.
set -euo pipefail
raiz="$(cd "$(dirname "$0")/.." && pwd)"
pasta="$(mktemp -d)"
trap 'rm -rf "$pasta"' EXIT
cp "$raiz/servidor/deploy.sh" "$pasta/"
mkdir "$pasta/bin"
cat > "$pasta/bin/docker" <<'D'
#!/usr/bin/env bash
echo "$VIRGILIO_TAG $*" >> "$REGISTRO"
[[ "$2" == up && "$VIRGILIO_TAG" == quebrada ]] && exit 1
exit 0
D
chmod +x "$pasta/bin/docker"
export PATH="$pasta/bin:$PATH" REGISTRO="$pasta/registro"

falhou() { echo "FALHOU: $1" >&2; exit 1; }
deploy() { "$pasta/deploy.sh" "$@" > /dev/null 2>&1; }

if deploy v1; then falhou "aceitou sem virgilio.env"; fi
touch "$pasta/virgilio.env"
if deploy; then falhou "aceitou sem versão"; fi
if deploy 'v1; rm -rf /'; then falhou "aceitou versão com comando"; fi
[[ ! -e "$REGISTRO" ]] || falhou "chamou o docker com dados errados"

if deploy quebrada; then falhou "primeira versão quebrada passou"; fi
[[ ! -e "$pasta/.versao" ]] || falhou "gravou versão quebrada"
deploy v1 || falhou "não subiu v1"
[[ "$(cat "$pasta/.versao")" == v1 ]] || falhou "não gravou v1"
if deploy quebrada; then falhou "versão quebrada deu certo"; fi
[[ "$(cat "$pasta/.versao")" == v1 ]] || falhou "perdeu a versão anterior"
[[ "$(grep ' compose up' "$REGISTRO" | tail -1)" == v1* ]] || falhou "não voltou para v1"
echo "deploy.sh: tudo certo"
