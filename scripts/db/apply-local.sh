#!/usr/bin/env bash
# Recria um banco de teste em PostgreSQL puro: shim + todas as migrations.
# Uso: DATABASE_URL=postgres://postgres@127.0.0.1:54329/postgres scripts/db/apply-local.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
ADMIN_URL="${DATABASE_URL:?Defina DATABASE_URL (superusuário)}"
DB="${TEST_DB_NAME:-content_os_test}"
psql "$ADMIN_URL" -v ON_ERROR_STOP=1 -q -c "drop database if exists $DB with (force)" -c "create database $DB"
TEST_URL="${ADMIN_URL%/*}/$DB"
psql "$TEST_URL" -v ON_ERROR_STOP=1 -q -f "$ROOT/scripts/db/supabase-shim.sql"
for f in "$ROOT"/supabase/migrations/*.sql; do
  echo "→ $(basename "$f")"
  psql "$TEST_URL" -v ON_ERROR_STOP=1 -q -f "$f"
done
echo "✓ Banco de teste pronto: $TEST_URL"
