#!/usr/bin/env bash
# Confirme un paiement de test (développement uniquement) via l'Edge Function mock-confirm-payment.
# Usage : MOCK_CONFIRM_SECRET=... SUPABASE_URL=... scripts/mock-confirm.sh CP-20261213... [succeeded|failed|cancelled]
set -euo pipefail
: "${SUPABASE_URL:?SUPABASE_URL requis}" "${MOCK_CONFIRM_SECRET:?MOCK_CONFIRM_SECRET requis}"
REF="${1:?référence de paiement requise}"
OUTCOME="${2:-succeeded}"
curl -sS -X POST "$SUPABASE_URL/functions/v1/mock-confirm-payment" \
  -H "Content-Type: application/json" -H "x-mock-secret: $MOCK_CONFIRM_SECRET" \
  ${SUPABASE_ANON_KEY:+-H "Authorization: Bearer $SUPABASE_ANON_KEY"} \
  -d "{\"provider_reference\":\"$REF\",\"outcome\":\"$OUTCOME\"}"
echo
