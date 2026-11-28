#!/bin/bash
# Copies docs/wiki/*.md into the GitHub wiki and pushes.
# Before the first run, open the repo's Wiki tab on GitHub and save any first page once.
# This overwrites pages edited on the website: edit docs/wiki/ instead.
set -euo pipefail
cd "$(dirname "$0")/.."
REMOTE="$(git remote get-url origin)"
WIKI="${REMOTE%.git}.wiki.git"
SHA="$(git rev-parse --short HEAD)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

git clone --quiet "$WIKI" "$TMP"
find "$TMP" -maxdepth 1 -name '*.md' -delete
cp docs/wiki/*.md "$TMP/"
cd "$TMP"
git add -A
if git diff --cached --quiet; then
  echo "Wiki already up to date."
  exit 0
fi
git commit --quiet -m "Sync wiki from docs/wiki at $SHA"
git push --quiet
echo "✓ Wiki published from $SHA"
