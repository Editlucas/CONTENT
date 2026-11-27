#!/usr/bin/env bash
# =============================================================================
# Sobe o Supabase local e gera apps/web/.env.local automaticamente.
# Funciona no GitHub Codespaces (URLs públicas *.app.github.dev) e localmente.
# Uso: pnpm cloud:setup
# =============================================================================
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"

if [[ -n "${CODESPACE_NAME:-}" ]]; then
  DOMAIN="${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-app.github.dev}"
  APP_URL="https://${CODESPACE_NAME}-3000.${DOMAIN}"
  API_URL="https://${CODESPACE_NAME}-54321.${DOMAIN}"
  # Sobrescreve supabase/config.jsonc só nesta execução: links de e-mail e
  # redirecionamentos passam a apontar para as URLs do Codespace.
  export SUPABASE_AUTH_SITE_URL="$APP_URL"
  export SUPABASE_AUTH_EXTERNAL_URL="$API_URL/auth/v1"
else
  APP_URL="http://localhost:3000"
  API_URL="http://127.0.0.1:54321"
fi

if [[ ! -d node_modules ]] || [[ ! -e node_modules/.bin/supabase ]]; then
  echo "→ Instalando dependências (pnpm install)..."
  pnpm install
fi

if ! docker info >/dev/null 2>&1; then
  echo "✗ O Docker não está disponível."
  echo "  No Codespaces: aguarde 1 minuto após abrir e tente de novo."
  echo "  Na sua máquina: abra o Docker Desktop e espere ficar 'running'."
  exit 1
fi

echo "→ Iniciando o Supabase local (a primeira vez leva alguns minutos)..."
pnpm exec supabase start -x vector,logflare,edge-runtime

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
cat > "$ENV_FILE" <<ENV
# Gerado por scripts/cloud/start.sh — valores do Supabase LOCAL (não são segredos de produção).
NEXT_PUBLIC_SITE_URL=$APP_URL
NEXT_PUBLIC_SUPABASE_URL=$API_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=$PUBLISHABLE_KEY
SUPABASE_SECRET_KEY=$SECRET_KEY
ENV
echo "✓ $ENV_FILE criado"

if [[ -n "${CODESPACE_NAME:-}" ]]; then
  # O navegador e o servidor Next acessam a API pelo endereço público do Codespace.
  # A API exige a chave publishable e aplica RLS; a chave secreta nunca sai do servidor.
  # Porta 3000 (app) também pública para evitar o erro 401 do Codespaces ao abrir
  # o link fora do painel. O app exige login; 54324 (e-mails) permanece privada.
  for port in 54321 3000; do
    if gh codespace ports visibility "$port:public" -c "$CODESPACE_NAME" >/dev/null 2>&1; then
      echo "✓ Porta $port liberada"
    else
      echo "! Não consegui liberar a porta $port automaticamente."
      echo "  Aba PORTAS → botão direito em $port → Visibilidade da porta → Pública."
    fi
  done
fi

cat <<INFO

=====================================================================
 Pronto! Agora rode:  pnpm --filter @content-os/web dev

 App web .............. $APP_URL
 E-mails de teste ..... abra pela aba PORTAS (54324) no ícone do globo
 Banco (Studio) ....... ${APP_URL/-3000./-54323.}
=====================================================================
INFO
