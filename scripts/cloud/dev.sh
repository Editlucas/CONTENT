#!/usr/bin/env bash
# =============================================================================
# Liga o app com tudo atualizado: dependências, banco e servidor web.
# Seguro para rodar a qualquer momento (para cópias antigas do app antes).
# Uso: pnpm app
# =============================================================================
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"

echo "→ Parando cópias anteriores do app (se houver)..."
pkill -f "next dev" 2>/dev/null || true
sleep 1

echo "→ Instalando/atualizando dependências..."
pnpm install --prefer-offline

bash scripts/cloud/start.sh

echo "→ Aplicando atualizações do banco (sem apagar dados)..."
pnpm exec supabase migration up || echo "! Não foi possível aplicar migrations agora."

echo "→ Ligando o app..."
exec pnpm --filter @content-os/web dev
