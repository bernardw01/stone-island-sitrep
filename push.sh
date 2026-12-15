#!/usr/bin/env bash
# Pushes main to GitHub. The token is read from $GITHUB_TOKEN or from a gitignored file named .github-key here.
# The token is sent only as an HTTP header and is never printed.
set -euo pipefail
cd "$(dirname "$0")"
REPO="${GITHUB_REPO:-https://github.com/bernardw01/stone-island-sitrep.git}"
TOKEN="${GITHUB_TOKEN:-}"
[ -z "$TOKEN" ] && [ -f .github-key ] && TOKEN="$(tr -d '[:space:]' < .github-key)"
[ -z "$TOKEN" ] && { echo "No GitHub token. Put it in .github-key or set GITHUB_TOKEN." >&2; exit 1; }
AUTH="$(printf 'x-access-token:%s' "$TOKEN" | base64 | tr -d '\n')"
GIT_TERMINAL_PROMPT=0 git -c "http.extraHeader=Authorization: Basic $AUTH" push "$REPO" main
