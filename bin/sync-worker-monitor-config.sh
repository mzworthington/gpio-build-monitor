#!/usr/bin/env bash
# Build MONITOR_CONFIG JSON from monitor/api/monitor/integrations.yaml and upload to the Worker.
# Usage (from repo root):
#   bin/sync-worker-monitor-config.sh
#   bin/sync-worker-monitor-config.sh --dry-run
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

DRY_RUN=0
[[ "${1:-}" == "--dry-run" ]] && DRY_RUN=1

CONF="${CONF_FILE:-monitor/api/monitor/integrations.yaml}"
[[ -f "$CONF" ]] || {
  echo "Missing $CONF - commit integrations.yaml or set CONF_FILE" >&2
  exit 1
}

command -v python3 >/dev/null || {
  echo "Missing python3" >&2
  exit 1
}

PYTHON=python3
if [[ -x "$ROOT/.venv/bin/python" ]]; then
  PYTHON="$ROOT/.venv/bin/python"
fi

export PYTHONPATH="$ROOT/monitor/api${PYTHONPATH:+:$PYTHONPATH}"

OUT="$("$PYTHON" - "$CONF" <<'PY'
import json
import sys
from pathlib import Path

path = Path(sys.argv[1])
try:
    import yaml
    from monitor.worker_monitor_config import worker_monitor_config_from_raw
except ImportError as exc:
    sys.stderr.write(
        "Need PyYAML (+ monitor on PYTHONPATH). Run bin/bootstrap or: pip install pyyaml\n"
        f"{exc}\n"
    )
    sys.exit(1)

raw = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
print(json.dumps(worker_monitor_config_from_raw(raw), indent=2))
PY
)"

echo "$OUT"

if [[ "$DRY_RUN" == "1" ]]; then
  echo "(dry-run - not uploading)" >&2
  exit 0
fi

if [[ "$(echo "$OUT" | "$PYTHON" -c 'import json,sys; print(len(json.load(sys.stdin).get("integrations") or []))')" == "0" ]]; then
  echo "No integrations to upload (empty list is OK - Worker will show Idle)." >&2
fi

printf '%s' "$OUT" | (cd monitor/device/web && pnpm exec wrangler secret put MONITOR_CONFIG --name gpio-build-monitor)
echo "✓ MONITOR_CONFIG updated on Worker gpio-build-monitor"
