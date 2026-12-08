#!/usr/bin/env bash
set -euo pipefail
bundle="$(mktemp -d)"
trap 'rm -rf "$bundle"' EXIT
export WRANGLER_SEND_METRICS=false
npm exec -- wrangler deploy --dry-run --outdir "$bundle"
node scripts/serve-worker-e2e.ts "$bundle/index.js"
