#!/usr/bin/env bash
set -euo pipefail

exec python3 -m uvicorn app.backend.main:app \
  --env-file app/backend/.env \
  --host 127.0.0.1 \
  --workers "${KEITARO_API_WORKERS:-2}" \
  "$@"
