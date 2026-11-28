#!/bin/bash
# Connects your dev tools to Khor. Safe to run more than once; backs up each file before changing it.
#   1. Claude Code: Stop -> done, Notification -> waiting   (~/.claude/settings.json)
#   2. zsh: a failed command -> error, a successful one -> success, which ends a streak  (~/.zshrc)
#   3. git commits: printed instructions only (hooks are per repository)
set -euo pipefail
cd "$(dirname "$0")/.."

BIN="$HOME/.khor/bin"
EVENT="$BIN/khor-event"
mkdir -p "$BIN"
install -m 755 scripts/khor-event "$EVENT"
echo "✓ Installed $EVENT"

# 1. Claude Code
SETTINGS="$HOME/.claude/settings.json"
mkdir -p "$HOME/.claude"
[ -f "$SETTINGS" ] && cp "$SETTINGS" "$SETTINGS.bak-khor"
/usr/bin/python3 - "$SETTINGS" "$EVENT" <<'PY'
import json, os, sys
path, event = sys.argv[1], sys.argv[2]
data = {}
if os.path.exists(path):
    with open(path) as f:
        text = f.read().strip()
        data = json.loads(text) if text else {}
hooks = data.setdefault("hooks", {})

def present(groups, needles):
    for g in groups:
        for h in g.get("hooks", []):
            cmd = h.get("command", "").replace('"', "")
            if any(n in cmd for n in needles):
                return True
    return False

def add(event_name, khor_name, needles):
    groups = hooks.setdefault(event_name, [])
    if present(groups, needles):
        print(f"• Claude Code {event_name} hook already set")
        return
    groups.append({"hooks": [{"type": "command", "command": f'"{event}" {khor_name}'}]})
    print(f"✓ Claude Code {event_name} hook added")

add("Stop", "done", ["khor-event done", "khor-event claude-done", "/event/done"])
add("Notification", "waiting", ["khor-event waiting", "khor-event claude-waiting", "/event/waiting"])
with open(path, "w") as f:
    json.dump(data, f, indent=2)
    f.write("\n")
PY

# 2. zsh
ZSHRC="$HOME/.zshrc"
MARK="# >>> khor >>>"
if grep -qF "$MARK" "$ZSHRC" 2>/dev/null; then
  echo "• zsh hook already present"
else
  [ -f "$ZSHRC" ] && cp "$ZSHRC" "$ZSHRC.bak-khor"
  cat >> "$ZSHRC" <<'ZSH'

# >>> khor >>>
# Tells the Khor wallpaper when a command fails or succeeds. Remove this block to turn it off.
_khor_preexec() { _khor_ran=1 }
_khor_precmd() {
  local s=$?
  [[ -z $_khor_ran ]] && return
  unset _khor_ran
  if (( s != 0 && s != 130 )); then   # 130 is Ctrl-C, not counted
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
fi

echo
echo "Optional, per repository: flamingos take off when you commit."
echo "  install -m 755 $(pwd)/hooks/git-post-commit <repo>/.git/hooks/post-commit"
