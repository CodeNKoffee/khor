#!/bin/bash
# Connects dev events to the wallpaper. Safe to run more than once.
#  1. Claude Code: "Stop" -> claude-done, "Notification" -> claude-waiting
#  2. zsh: failed commands -> error, successful commands -> success
# A backup of each file is made before it is changed.
set -euo pipefail
TIDE="$HOME/.khor/bin/khor-event"
[ -x "$TIDE" ] || { echo "Run scripts/build-app.sh first (it installs $TIDE)."; exit 1; }

# 1. Claude Code hooks (~/.claude/settings.json)
SETTINGS="$HOME/.claude/settings.json"
mkdir -p "$HOME/.claude"
[ -f "$SETTINGS" ] && cp "$SETTINGS" "$SETTINGS.bak-khor"
/usr/bin/python3 - "$SETTINGS" "$TIDE" <<'PY'
import json, os, sys
path, tide = sys.argv[1], sys.argv[2]
data = {}
if os.path.exists(path):
    with open(path) as f:
        txt = f.read().strip()
        data = json.loads(txt) if txt else {}
hooks = data.setdefault("hooks", {})
def add(event, name):
    cmd = f'"{tide}" {name}'
    groups = hooks.setdefault(event, [])
    if any(h.get("command") == cmd for g in groups for h in g.get("hooks", [])):
        return
    groups.append({"hooks": [{"type": "command", "command": cmd}]})
add("Stop", "claude-done")
add("Notification", "claude-waiting")
with open(path, "w") as f:
    json.dump(data, f, indent=2)
    f.write("\n")
print("✓ Claude Code hooks added to", path)
PY

# 2. zsh error streak (~/.zshrc)
ZSHRC="$HOME/.zshrc"
MARK="# >>> khor >>>"
if ! grep -qF "$MARK" "$ZSHRC" 2>/dev/null; then
  [ -f "$ZSHRC" ] && cp "$ZSHRC" "$ZSHRC.bak-khor"
  cat >> "$ZSHRC" <<'ZSH'

# >>> khor >>>
# Tells the Khor wallpaper when a command fails or succeeds.
_khor_preexec() { _khor_ran=1 }
_khor_precmd() {
  local s=$?
  [[ -z $_khor_ran ]] && return
  unset _khor_ran
  if (( s != 0 && s != 130 )); then   # 130 = Ctrl-C, not counted
    "$HOME/.khor/bin/khor-event" error &!
  else
    "$HOME/.khor/bin/khor-event" success &!
  fi
}
autoload -Uz add-zsh-hook
add-zsh-hook preexec _khor_preexec
add-zsh-hook precmd _khor_precmd
# <<< khor <<<
ZSH
  echo "✓ zsh hook added to $ZSHRC (open a new terminal tab to use it)"
else
  echo "• zsh hook already present"
fi

echo
echo "Optional, per repository: celebrate commits with flamingos."
echo "  cp $(cd "$(dirname "$0")" && pwd)/git-post-commit <repo>/.git/hooks/post-commit"
