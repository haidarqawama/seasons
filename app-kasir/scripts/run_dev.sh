#!/usr/bin/env bash
# Jalankan aplikasi kasir ke backend lokal (emulator Android).
# Pakai env/dev.env bila ada; kalau tidak, API_BASE_URL (default emulator lokal).
set -euo pipefail
cd "$(dirname "$0")/.."
if [ -f env/dev.env ]; then
  exec flutter run --dart-define-from-file=env/dev.env "$@"
fi
exec flutter run \
  --dart-define=API_BASE_URL="${API_BASE_URL:-http://10.0.2.2:8080}" \
  "$@"
