#!/usr/bin/env bash
# =============================================================================
# Prepara o ambiente de desenvolvimento: dependências, Supabase local e
# apps/web/.env.local. Idempotente (pode rodar várias vezes).
#
# No GitHub Codespaces roda sozinho ao abrir o editor (ver .devcontainer).
# O navegador acessa o Supabase via /supabase no próprio app (proxy reverso),
# então NENHUMA porta do Supabase precisa ser pública.
# Uso manual: pnpm cloud:setup
# =============================================================================
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"

if [[ ! -e node_modules/.bin/supabase ]]; then
  echo "→ Instalando dependências (pnpm install)..."
  pnpm install
fi

echo "→ Aguardando o Docker..."
for _ in $(seq 1 60); do
  docker info >/dev/null 2>&1 && break
  sleep 2
done
if ! docker info >/dev/null 2>&1; then
  echo "✗ O Docker não ficou disponível. Feche e reabra o Codespace (ou abra o Docker Desktop)."
  exit 1
fi

if [[ -n "${CODESPACE_NAME:-}" ]]; then
  DOMAIN="${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-app.github.dev}"
  APP_URL="https://${CODESPACE_NAME}-3000.${DOMAIN}"
  PUBLIC_API_URL="$APP_URL/supabase"
  INTERNAL_API_URL="http://127.0.0.1:54321"
  # Links de e-mail e redirecionamentos apontam para o app (não para localhost).
  export SUPABASE_AUTH_SITE_URL="$APP_URL"
  export SUPABASE_AUTH_EXTERNAL_URL="$PUBLIC_API_URL/auth/v1"
else
  APP_URL="http://localhost:3000"
  PUBLIC_API_URL="http://127.0.0.1:54321"
  INTERNAL_API_URL=""
fi

if pnpm exec supabase status >/dev/null 2>&1; then
  echo "✓ Supabase já está rodando"
else
  echo "→ Iniciando o Supabase local (a primeira vez leva alguns minutos)..."
  pnpm exec supabase start -x vector,logflare,edge-runtime
fi

STATUS_JSON="$(pnpm exec supabase status -o json 2>/dev/null)"
read_key() {
  node -e '
    const s = JSON.parse(process.argv[1]);
    for (const k of process.argv.slice(2)) if (s[k]) { process.stdout.write(s[k]); process.exit(0); }
    process.exit(1);
  ' "$STATUS_JSON" "$@"
}
PUBLISHABLE_KEY="$(read_key PUBLISHABLE_KEY ANON_KEY)"
SECRET_KEY="$(read_key SECRET_KEY SERVICE_ROLE_KEY)"

ENV_FILE="apps/web/.env.local"
{
  echo "# Gerado por scripts/cloud/start.sh — valores do Supabase LOCAL (não são segredos de produção)."
  echo "NEXT_PUBLIC_SITE_URL=$APP_URL"
  echo "NEXT_PUBLIC_SUPABASE_URL=$PUBLIC_API_URL"
  echo "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=$PUBLISHABLE_KEY"
  echo "SUPABASE_SECRET_KEY=$SECRET_KEY"
  [[ -n "$INTERNAL_API_URL" ]] && echo "SUPABASE_INTERNAL_URL=$INTERNAL_API_URL"
} > "$ENV_FILE"
echo "✓ $ENV_FILE atualizado"

cat <<INFO

=====================================================================
 Ambiente pronto!
 App web ........... $APP_URL
 E-mails de teste .. aba PORTAS → 54324 → ícone do globo
 Banco (Studio) .... aba PORTAS → 54323 → ícone do globo
=====================================================================
INFO
