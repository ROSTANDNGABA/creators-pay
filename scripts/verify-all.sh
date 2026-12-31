#!/usr/bin/env bash
# Exécute toute la qualité du dépôt. Prérequis : PostgreSQL local accessible (voir README), Deno, Node 22.
# Usage : PGHOST=localhost PGPORT=5432 PGUSER=postgres scripts/verify-all.sh
set -uo pipefail
cd "$(dirname "$0")/.."
FAIL=0
step() { echo; echo "=== $1"; shift; if "$@"; then echo "--> OK"; else echo "--> ECHEC"; FAIL=1; fi; }

step "Mobile : TypeScript"       npx tsc --noEmit
step "Mobile : ESLint"           npx eslint . --max-warnings=0
step "Mobile : Jest"             npx jest
step "Mobile : export Android"   npx expo export --platform android --output-dir /tmp/cp-export
step "SQL : migrations + tests"  scripts/run-sql-tests.sh
# --config évite que Deno 2 remonte jusqu'au tsconfig.json du root (jsx=react-native,
# option React Native non supportée par le compilateur Deno).
step "Edge Functions : Deno"     bash -c "cd supabase/functions && npx -y deno test --no-check --config tsconfig.json tests/handlers_test.ts tests/push_test.ts"
step "Edge Functions : types"    bash -c "cd supabase/functions && npx -y deno check --config tsconfig.json deno.d.ts _shared/handlers.ts _shared/providers.ts _shared/push.ts send-push/index.ts tests/handlers_test.ts tests/push_test.ts"
(cd admin-web
  step "Admin : TypeScript"      npx tsc --noEmit
  step "Admin : ESLint"          npx eslint . --max-warnings=0
  step "Admin : Vitest"          npx vitest run
  step "Admin : next build"      env NEXT_PUBLIC_SUPABASE_URL=http://localhost:54399 NEXT_PUBLIC_SUPABASE_ANON_KEY=anon-test npx next build
  step "Admin : Playwright"      npx playwright test)
echo; [ $FAIL -eq 0 ] && echo "TOUT EST VERT" || echo "DES ETAPES ONT ECHOUE"
exit $FAIL
