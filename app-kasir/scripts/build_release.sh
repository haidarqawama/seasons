#!/usr/bin/env bash
# Build APK release dengan API produksi.
set -euo pipefail
cd "$(dirname "$0")/.."
exec flutter build apk --release --dart-define-from-file=env/prod.env "$@"
