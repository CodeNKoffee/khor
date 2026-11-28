#!/bin/bash
# Builds Khor.app locally and signs it on this Mac.
# Needs only the free Xcode Command Line Tools:  xcode-select --install
set -euo pipefail
cd "$(dirname "$0")/.."

echo "› Building (release)…"
swift build -c release --package-path mac

APP="build/Khor.app"
rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
cp "mac/.build/release/Khor" "$APP/Contents/MacOS/Khor"
cp mac/Info.plist "$APP/Contents/Info.plist"
cp -R web "$APP/Contents/Resources/web"

# Sign with a stable local certificate if one exists, otherwise ad hoc.
# A stable identity keeps the Screen Recording permission across rebuilds.
IDENTITY="-"
if security find-identity -v -p codesigning 2>/dev/null | grep -q "Khor Local"; then
  IDENTITY="Khor Local"
fi
echo "› Signing with identity: $IDENTITY"
codesign --force --deep --sign "$IDENTITY" "$APP"

# User folder: settings, custom sounds and the hook helper.
mkdir -p "$HOME/.khor/bin" "$HOME/.khor/sounds"
install -m 755 scripts/khor-event "$HOME/.khor/bin/khor-event"
[ -f "$HOME/.khor/config.json" ] || cp scripts/config.example.json "$HOME/.khor/config.json"
cp scripts/SOUNDS.txt "$HOME/.khor/sounds/README.txt"

echo "✓ Built: $APP"
echo "  Move it to /Applications, then open it once (right-click → Open the first time)."
