#!/usr/bin/env bash
# Zips this folder and uploads it to Tiiny Host, replacing stone-island-sitrep.tiiny.site.
# The API key is read from $TIINYHOST_API_KEY or from a gitignored file named .tiiny-key here.
set -euo pipefail
cd "$(dirname "$0")"
DOMAIN="${TIINY_DOMAIN:-stone-island-sitrep.tiiny.site}"
KEY="${TIINYHOST_API_KEY:-}"
[ -z "$KEY" ] && [ -f .tiiny-key ] && KEY="$(tr -d '[:space:]' < .tiiny-key)"
[ -z "$KEY" ] && { echo "No API key. Put it in .tiiny-key or set TIINYHOST_API_KEY." >&2; exit 1; }
ZIP="$(mktemp -t sitrep.XXXXXX).zip"
zip -qr "$ZIP" index.html analytics.js live-river.js style.css terms.html resources.html stone-island-flood-dashboard.html archive collection-status manifest.webmanifest sw.js pwa.css pwa.js icons
curl -fsS -X POST https://ext.tiiny.host/v1/upload \
  -H "x-api-key: $KEY" \
  -F "files=@$ZIP" \
  -F "domain=$DOMAIN"
echo
rm -f "$ZIP"
