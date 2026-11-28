# Getting Started

## What you need

- A Mac on macOS 14.4 or later (Apple silicon).
- Xcode, or just the command line tools: `xcode-select --install`.
- No paid Apple Developer account. The app is signed ad hoc, which is enough for your own Mac.

## Install

```bash
git clone https://github.com/CodeNKoffee/khor.git
cd khor
./build.sh install
```

This builds `Khor.app`, copies it to `~/Applications` and opens it. Look for the fish icon in the menu bar.

## First launch

- macOS asks for **System Audio Recording**. Allow it if you want the fish to dance to your music. Khor measures loudness only and records nothing.
- Ad-hoc builds change signature on every rebuild, so macOS may ask again after you rebuild.
- To start it with your Mac, choose **Open at login** in the menu.

## Check it's working

Move the cursor over the bare desktop: ripples spread and the fish follow. Click the desktop to drop food.
Menu → **Test events** → **Claude Code finished** should make a fish leap.
