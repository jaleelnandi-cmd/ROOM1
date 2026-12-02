#!/usr/bin/env bash
set -euo pipefail

# Pushes this project to GitHub using GITHUB_TOKEN (or GH_TOKEN) from the environment.
# Optional env vars:
#   GITHUB_REPO_NAME  — repository name to create/push (default: ROOM1)
#   GITHUB_PRIVATE    — "true" or "false" when creating a new repo (default: false)
#   GITHUB_REMOTE_URL — explicit https://github.com/<owner>/<repo>.git URL (default: origin if configured)

TOKEN="${GITHUB_TOKEN:-${GH_TOKEN:-}}"
REPO_NAME="${GITHUB_REPO_NAME:-ROOM1}"
IS_PRIVATE="${GITHUB_PRIVATE:-false}"
REMOTE_URL="${GITHUB_REMOTE_URL:-}"

if [ -z "$TOKEN" ]; then
  echo "Error: GITHUB_TOKEN (or GH_TOKEN) is not set in environment variables." >&2
  echo "Add GITHUB_TOKEN in your environment secrets (or export it locally) and re-run:" >&2
  echo "  bash scripts/push-to-github.sh" >&2
  exit 1
fi

if [ -z "$REMOTE_URL" ] && git remote get-url origin >/dev/null 2>&1; then
  REMOTE_URL="$(git remote get-url origin)"
fi

if [ -z "$REMOTE_URL" ]; then
  USER_JSON="$(curl -fsSL -H "Authorization: Bearer $TOKEN" -H "Accept: application/vnd.github+json" https://api.github.com/user)"
  OWNER="$(node -e 'const u = JSON.parse(process.argv[1]); if (!u.login) process.exit(1); console.log(u.login);' "$USER_JSON")"

  HTTP_CODE="$(curl -sS -o /tmp/gh-repo-check.json -w '%{http_code}' \
    -H "Authorization: Bearer $TOKEN" \
    -H "Accept: application/vnd.github+json" \
    "https://api.github.com/repos/$OWNER/$REPO_NAME")"

  if [ "$HTTP_CODE" = "404" ]; then
    echo "Creating GitHub repository $OWNER/$REPO_NAME..."
    CREATE_BODY="$(node -e 'console.log(JSON.stringify({ name: process.argv[1], description: "StarTech — Unified Offline-First Hospitality Guest Register PWA", private: process.argv[2] === "true" }))' "$REPO_NAME" "$IS_PRIVATE")"
    curl -fsSL -X POST \
      -H "Authorization: Bearer $TOKEN" \
      -H "Accept: application/vnd.github+json" \
      -d "$CREATE_BODY" \
      https://api.github.com/user/repos >/dev/null
  elif [ "$HTTP_CODE" != "200" ]; then
    echo "GitHub API check failed with HTTP $HTTP_CODE:" >&2
    cat /tmp/gh-repo-check.json >&2
    rm -f /tmp/gh-repo-check.json
    exit 1
  fi
  rm -f /tmp/gh-repo-check.json
  REMOTE_URL="https://github.com/$OWNER/$REPO_NAME.git"
fi

if git remote get-url origin >/dev/null 2>&1; then
  git remote set-url origin "$REMOTE_URL"
else
  git remote add origin "$REMOTE_URL"
fi

AUTH_B64="$(printf 'x-access-token:%s' "$TOKEN" | base64 | tr -d '\n')"
git -c "http.https://github.com/.extraheader=AUTHORIZATION: basic $AUTH_B64" push -u origin main

CLEAN_URL="${REMOTE_URL%.git}"
echo "Successfully pushed to GitHub: $CLEAN_URL"
