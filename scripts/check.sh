#!/usr/bin/env bash
# The one command that says whether a change is done. CI runs it on every PR.
# It starts its own server on a free port with a temporary DATA_DIR.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

[ -d node_modules ] || npm ci --no-audit --no-fund
npm test
echo "All checks passed."
