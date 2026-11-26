#!/usr/bin/env bash
# Jalankan aplikasi kasir ke backend lokal (emulator Android).
set -euo pipefail
cd "$(dirname "$0")/.."
exec flutter run --dart-define-from-file=env/dev.env "$@"
