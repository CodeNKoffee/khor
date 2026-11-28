#!/bin/zsh
# Builds Khor.app locally. No paid Apple Developer account needed: the app is signed ad hoc,
# which is enough to run on your own Mac.
#   ./build.sh           build into build/Khor.app
#   ./build.sh install   also copy to ~/Applications and launch it
set -euo pipefail
cd "$(dirname "$0")"

APP=build/Khor.app
rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"

swiftc -O -swift-version 5 -target arm64-apple-macos14.4 \
  mac/Sources/*.swift -o "$APP/Contents/MacOS/Khor" \
  -framework AppKit -framework WebKit -framework CoreAudio -framework AudioToolbox \
  -framework Network -framework IOKit -framework ServiceManagement

cp mac/Info.plist "$APP/Contents/Info.plist"
cp -R web "$APP/Contents/Resources/web"
codesign --force --sign - "$APP"
echo "Built $APP"

if [[ "${1:-}" == "install" ]]; then
  pkill -x Khor 2>/dev/null || true
  mkdir -p ~/Applications
  rm -rf ~/Applications/Khor.app
  cp -R "$APP" ~/Applications/
  open ~/Applications/Khor.app
  echo "Installed to ~/Applications and launched"
fi
