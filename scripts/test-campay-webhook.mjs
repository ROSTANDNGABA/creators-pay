#!/usr/bin/env node
// Test bout en bout du webhook CamPay (démo) sans exposer les secrets.
// Prérequis : un paiement initié côté app (provider_reference CP-... connu) et
// la référence transaction CamPay (provider_transaction_id / référence retournée par CamPay).
//
// Usage :
//   SUPABASE_URL=https://<ref>.supabase.co \
//   CAMPAY_WEBHOOK_KEY=<secret> \
//   node scripts/test-campay-webhook.mjs <CP-REFERENCE> <CAMPAY-REFERENCE> [SUCCESSFUL|FAILED|CANCELLED]

import crypto from "node:crypto";

const [, , cpRef, campayRef, campayStatus = "SUCCESSFUL"] = process.argv;
const supabaseUrl = process.env.SUPABASE_URL;
const key = process.env.CAMPAY_WEBHOOK_KEY;

if (!supabaseUrl || !key || !cpRef || !campayRef) {
  console.error(
    "Usage: SUPABASE_URL=... CAMPAY_WEBHOOK_KEY=... node scripts/test-campay-webhook.mjs <CP-REFERENCE> <CAMPAY-REFERENCE> [SUCCESSFUL|FAILED|CANCELLED]",
  );
  process.exit(2);
}

const b64url = (value) =>
  Buffer.from(value).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
const payload = b64url(
  JSON.stringify({
    reference: campayRef,
    status: campayStatus,
    external_reference: cpRef,
  }),
);
const signature = crypto
  .createHmac("sha256", key)
  .update(`${header}.${payload}`)
  .digest("base64")
  .replace(/\+/g, "-")
  .replace(/\//g, "_")
  .replace(/=+$/, "");

const body = {
  reference: campayRef,
  external_reference: cpRef,
  status: campayStatus,
  signature: `${header}.${payload}.${signature}`,
};

const res = await fetch(`${supabaseUrl}/functions/v1/payment-webhook`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});
const text = await res.text();
console.log(res.status, text);
if (!res.ok) process.exit(1);
