#!/bin/bash
# Removes Khor and everything it added to your Mac. Asks before deleting; backs up the files it edits.
#   ./hooks/uninstall.sh          interactive
#   ./hooks/uninstall.sh --yes    no questions
set -euo pipefail

if [[ "${1:-}" != "--yes" ]]; then
  echo "This removes Khor.app, its settings, your Khor sounds and snapshots, khor-event,"
  echo "the zsh hook in ~/.zshrc, and Khor's Claude Code hooks."
  read -r -p "Continue? [y/N] " answer
  [[ "$answer" =~ ^[Yy]$ ]] || { echo "Nothing changed."; exit 0; }
fi

pkill -x Khor 2>/dev/null && echo "✓ Quit Khor" || true

for app in "$HOME/Applications/Khor.app" "/Applications/Khor.app"; do
  if [ -d "$app" ]; then rm -rf "$app" && echo "✓ Removed $app"; fi
done

SUPPORT="$HOME/Library/Application Support/Khor"
if [ -d "$SUPPORT" ]; then
  rm -rf "$SUPPORT" && echo "✓ Removed $SUPPORT (your sounds and snapshots)"
fi
defaults delete local.khor >/dev/null 2>&1 && echo "✓ Removed Khor's preferences" || true

if [ -d "$HOME/.khor" ]; then rm -rf "$HOME/.khor" && echo "✓ Removed ~/.khor (khor-event)"; fi

# zsh: delete the marked block only
ZSHRC="$HOME/.zshrc"
if grep -qF "# >>> khor >>>" "$ZSHRC" 2>/dev/null; then
  cp "$ZSHRC" "$ZSHRC.bak-khor-uninstall"
  /usr/bin/sed -i '' '/# >>> khor >>>/,/# <<< khor <<</d' "$ZSHRC"
  echo "✓ Removed the zsh hook (backup: ~/.zshrc.bak-khor-uninstall)"
fi

# Claude Code: drop only hooks that call Khor, keep everything else
SETTINGS="$HOME/.claude/settings.json"
if [ -f "$SETTINGS" ]; then
  cp "$SETTINGS" "$SETTINGS.bak-khor-uninstall"
  /usr/bin/python3 - "$SETTINGS" <<'PY'
import json, sys
path = sys.argv[1]
with open(path) as f:
    text = f.read().strip()
data = json.loads(text) if text else {}
hooks = data.get("hooks", {})
removed = 0
for event in list(hooks):
    kept_groups = []
    for group in hooks[event]:
        inner = [h for h in group.get("hooks", []) if not ("khor-event" in h.get("command", "") or "127.0.0.1:47823" in h.get("command", ""))]
        removed += len(group.get("hooks", [])) - len(inner)
        if inner:
            group["hooks"] = inner
            kept_groups.append(group)
    if kept_groups:
        hooks[event] = kept_groups
    else:
        del hooks[event]
if not hooks and "hooks" in data:
    del data["hooks"]
with open(path, "w") as f:
    json.dump(data, f, indent=2)
    f.write("\n")
print(f"✓ Removed {removed} Khor hook(s) from Claude Code (backup: {path}.bak-khor-uninstall)")
PY
fi

echo
echo "Done. If Khor still shows under System Settings → General → Login Items, remove it there."
echo "Git post-commit hooks you copied into repositories stay; delete <repo>/.git/hooks/post-commit if you added one."
