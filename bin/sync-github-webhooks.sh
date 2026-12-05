#!/usr/bin/env bash
# Sync GitHub webhook secret to the gpio-build-monitor repo Actions secret
# and create/update webhooks on every active GITHUB repo in integrations.yaml.
#
# Usage (from repo root):
#   export GITHUB_WEBHOOK_SECRET="$(openssl rand -hex 32)"
#   bin/sync-github-webhooks.sh
#
# Options:
#   --skip-gh-secret   Skip updating GITHUB_WEBHOOK_SECRET on the monitor repo
#   --dry-run          Print target repos and actions without calling gh
set -euo pipefail

WEBHOOK_URL="${WEBHOOK_URL:-https://monitor.mzworthington.co.uk/webhooks/github}"
MONITOR_REPO="${MONITOR_REPO:-mzworthington/gpio-build-monitor}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CONF="${CONF_FILE:-$ROOT/monitor/api/monitor/integrations.yaml}"

SKIP_GH_SECRET=0
DRY_RUN=0
for arg in "$@"; do
  case "$arg" in
    --skip-gh-secret) SKIP_GH_SECRET=1 ;;
    --dry-run) DRY_RUN=1 ;;
    -h|--help)
      sed -n '2,11p' "${BASH_SOURCE[0]}"
      exit 0
      ;;
    *)
      echo "Unknown option: $arg" >&2
      exit 1
      ;;
  esac
done

[[ -f "$CONF" ]] || {
  echo "Missing $CONF - commit integrations.yaml or set CONF_FILE" >&2
  exit 1
}

if [[ "$DRY_RUN" == "0" && -z "${GITHUB_WEBHOOK_SECRET:-}" ]]; then
  echo "Error: GITHUB_WEBHOOK_SECRET is not set." >&2
  echo "Generate one with: export GITHUB_WEBHOOK_SECRET=\"\$(openssl rand -hex 32)\"" >&2
  exit 1
fi

command -v python3 >/dev/null || { echo "Error: python3 is required." >&2; exit 1; }
if [[ "$DRY_RUN" == "0" ]]; then
  for cmd in gh jq; do
    command -v "$cmd" >/dev/null 2>&1 || { echo "Error: $cmd is required." >&2; exit 1; }
  done
fi

REPOS=()
while IFS= read -r line; do
  [[ -n "$line" ]] && REPOS+=("$line")
done < <(python3 - "$CONF" <<'PY'
import re
import sys

path = sys.argv[1]
items = []
cur = {}
with open(path, encoding="utf-8") as fh:
    for raw in fh:
        line = raw.split("#", 1)[0].strip()
        if not line:
            continue
        if line.startswith("- "):
            if cur:
                items.append(cur)
            cur = {}
            line = line[2:].strip()
        m = re.match(r"^([A-Za-z0-9_]+):\s*(.+)$", line)
        if m:
            cur[m.group(1)] = m.group(2).strip().strip("'\"")
if cur:
    items.append(cur)

for it in items:
    if it.get("type") == "GITHUB" and it.get("username") and it.get("repo"):
        print(f"{it['username']}/{it['repo']}")
PY
)

if [[ ${#REPOS[@]} -eq 0 ]]; then
  echo "Error: No GITHUB integrations found in $CONF" >&2
  exit 1
fi

if [[ "$DRY_RUN" == "1" ]]; then
  echo "(dry-run) Monitor repo secret target: $MONITOR_REPO (skip=$SKIP_GH_SECRET)"
  echo "(dry-run) Webhook URL: $WEBHOOK_URL"
  printf '(dry-run) Repo: %s\n' "${REPOS[@]}"
  exit 0
fi

# GitHub Actions forbids secret names starting with GITHUB_, so store as GH_WEBHOOK_SECRET.
if [[ "$SKIP_GH_SECRET" == "0" ]]; then
  echo "Setting GitHub Actions secret GH_WEBHOOK_SECRET on $MONITOR_REPO..."
  printf '%s' "$GITHUB_WEBHOOK_SECRET" | gh secret set GH_WEBHOOK_SECRET -R "$MONITOR_REPO"
fi

for slug in "${REPOS[@]}"; do
  hook_id="$(gh api "repos/$slug/hooks" --jq ".[] | select(.config.url == \"$WEBHOOK_URL\") | .id" | head -n1 || true)"

  if [[ -n "$hook_id" ]]; then
    echo "Updating hook #$hook_id on $slug..."
    jq -n --arg url "$WEBHOOK_URL" --arg secret "$GITHUB_WEBHOOK_SECRET" '{
      active: true,
      events: ["workflow_run", "pull_request", "dependabot_alert", "code_scanning_alert"],
      config: { url: $url, content_type: "json", secret: $secret }
    }' | gh api "repos/$slug/hooks/$hook_id" -X PATCH --input - >/dev/null
  else
    echo "Creating hook on $slug..."
    jq -n --arg url "$WEBHOOK_URL" --arg secret "$GITHUB_WEBHOOK_SECRET" '{
      name: "web",
      active: true,
      events: ["workflow_run", "pull_request", "dependabot_alert", "code_scanning_alert"],
      config: { url: $url, content_type: "json", secret: $secret }
    }' | gh api "repos/$slug/hooks" -X POST --input - >/dev/null
  fi
done

echo "✓ Synced ${#REPOS[@]} repositories to $WEBHOOK_URL"
echo "Note: Push to main on $MONITOR_REPO (or re-run CI/CD) to deploy GITHUB_WEBHOOK_SECRET to the Worker."
