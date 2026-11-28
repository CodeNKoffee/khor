# Getting Started

Khor is a menu-bar app. You build it once on your own Mac. It needs no Apple Developer account.

## Install in five minutes

1. Install the free command line tools: `xcode-select --install`
2. Download or clone the repository, then run `./scripts/build-app.sh` in it.
3. Move `build/Khor.app` to **Applications**.
4. Open it the first time with right-click → **Open**. macOS asks because the app is signed on your Mac, not by Apple.
5. The wallpaper appears behind your desktop icons, and a fish shows in the menu bar.

Then connect your dev tools with `./hooks/install-hooks.sh` (see [[Dev Hooks]]).

## The menu

| Item | What it does |
|---|---|
| **Mood** | Automatic follows the app in front. Pick one to lock it. |
| **Feed the fish** | Drops food in the middle of the tank. |
| **Summon** | Whale shark, Falcon, Flamingos or Fireworks, right now. |
| **Test dev events** | Plays each hook event so you can hear your sounds. |
| **Mute sounds** | Silences everything. The scene keeps moving. |
| **Beat sync with music** | Lets the fountain listen to system audio in the music mood. |
| **Pause wallpaper** | Freezes the scene and stops audio capture. |
| **Open at login** | Starts Khor when you log in. |
| **Open sounds folder** | Opens `~/.khor/sounds`. |
| **Edit settings** | Opens `~/.khor/config.json`. |
| **Reload wallpaper** | Rebuilds the wallpaper windows. |

## Keep permissions after rebuilding

Each ad hoc build looks like a new app to macOS, so it asks for audio permission again.
To avoid that, create a code-signing certificate named **Khor Local** in Keychain Access.
Go to **Certificate Assistant → Create a Certificate**, and choose the type **Code Signing**.
The build script finds it and uses it.
