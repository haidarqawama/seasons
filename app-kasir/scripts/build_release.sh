#!/usr/bin/env bash
# Build APK release. Pakai env/prod.env bila ada; kalau tidak, API_BASE_URL wajib.
#   API_BASE_URL=https://domain-kamu ./scripts/build_release.sh
set -euo pipefail
cd "$(dirname "$0")/.."
if [ -f env/prod.env ]; then
  exec flutter build apk --release --dart-define-from-file=env/prod.env "$@"
fi
: "${API_BASE_URL:?set API_BASE_URL=https://domain-backend-produksi}"
exec flutter build apk --release \
  --dart-define=API_BASE_URL="$API_BASE_URL" \
  "$@"
