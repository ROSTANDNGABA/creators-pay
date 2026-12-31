#!/usr/bin/env bash
# Applique les migrations sur une base locale vierge puis exécute supabase/tests/*.sql
# Usage : PGHOST=/tmp/pgd PGPORT=5440 PGUSER=postgres scripts/run-sql-tests.sh
set -euo pipefail
cd "$(dirname "$0")/.."
DB=${TEST_DB:-cp_test}
export PGHOST=${PGHOST:-localhost} PGPORT=${PGPORT:-5432} PGUSER=${PGUSER:-postgres}
psql -v ON_ERROR_STOP=1 -qc "drop database if exists $DB" postgres
psql -v ON_ERROR_STOP=1 -qc "create database $DB" postgres
P="psql -v ON_ERROR_STOP=1 -q -d $DB"
$P -c "create extension if not exists pgcrypto; create extension if not exists pg_trgm;"
$P -f supabase/tests/00_supabase_stub.sql
for f in supabase/migrations/*.sql; do echo "migration: $f"; $P -f "$f" 2>&1 | grep -v '^NOTICE' || true; done
$P -f supabase/tests/helpers.sql
$P -f supabase/tests/01_fixtures.sql
for f in supabase/tests/[1-9]*.sql; do echo "== $f"; $P -f "$f" 2>&1 | grep -E 'ECHEC|ERROR' || true; done
# Libellés ASCII : psql sur Windows envoie parfois les caractères accentués
# dans l'encodage local, ce qui casse le client UTF8 (invalid byte sequence).
$P -At -c "select count(*) filter (where ok) || ' passed, ' || count(*) filter (where not ok) || ' failed of ' || count(*) from test.results"
$P -At -c "select '  FAILED: ' || name || ' -> ' || coalesce(detail,'') from test.results where not ok"
FAILED=$($P -At -c "select count(*) from test.results where not ok")
[ "$FAILED" = "0" ]
