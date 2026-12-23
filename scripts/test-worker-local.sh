#!/usr/bin/env bash
set -euo pipefail
state="$(mktemp -d)"
trap 'rm -rf "$state"' EXIT
export WRANGLER_SEND_METRICS=false
npm exec -- wrangler deploy --dry-run --outdir "$state"
node scripts/test-worker.ts "$state/index.js"

node scripts/test-account-local.mjs "$state/index.js"
