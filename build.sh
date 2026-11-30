#!/bin/zsh
# Builds Khor.app locally. No paid Apple Developer account needed: the app is signed ad hoc,
# which is enough to run on your own Mac.
#   ./build.sh           build into build/Khor.app
#   ./build.sh install   also copy to Applications and launch it
set -euo pipefail
cd "$(dirname "$0")"

APP=build/Khor.app
rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"

swiftc -O -swift-version 5 -target arm64-apple-macos14.4 \
  mac/Sources/*.swift -o "$APP/Contents/MacOS/Khor" \
  -framework AppKit -framework WebKit -framework CoreAudio -framework AudioToolbox \
  -framework Network -framework IOKit -framework ServiceManagement -framework Carbon

cp mac/Info.plist "$APP/Contents/Info.plist"
cp mac/AppIcon.icns mac/MenuIcon.png mac/MenuIcon@2x.png "$APP/Contents/Resources/"
cp -R web "$APP/Contents/Resources/web"
rm -f "$APP/Contents/Resources/web/trailer.mp4" "$APP/Contents/Resources/web/trailer-preview.mp4"   # the trailer is for the website, not the app
codesign --force --sign - "$APP"
echo "Built $APP"

if [[ "${1:-}" == "install" ]]; then
  pkill -x Khor 2>/dev/null || true
  # /Applications, so Khor shows up in Launchpad and Spotlight like any app; your own folder if that isn't writable
  DEST=/Applications
  [[ -w "$DEST" ]] || { DEST=~/Applications; mkdir -p "$DEST"; }
  rm -rf "$DEST/Khor.app"
  cp -R "$APP" "$DEST/"
  open "$DEST/Khor.app"
  echo "Installed to $DEST and launched. After quitting, open Khor from Launchpad or Spotlight to start it again."
fi
