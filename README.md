<a href="https://khor.hatemsoliman.dev">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/banner-dark.png">
    <img alt="Khor (خور), Dubai Creek Live Wallpaper: the Dubai skyline across the Gulf on your Mac desktop" src="docs/readme/banner-light.png">
  </picture>
</a>

<h3 align="center">Khor – Dubai Creek Live Wallpaper</h3>

<p align="center">
  <a href="https://github.com/CodeNKoffee/khor/releases/latest/download/Khor.zip"><b>Download for Mac</b></a> ·
  <a href="https://khor.hatemsoliman.dev"><b>Open the demo</b></a> ·
  <a href="https://khor.hatemsoliman.dev/install">Install guide</a> ·
  <a href="#deploy-your-own-demo">Deploy</a> ·
  <a href="https://github.com/CodeNKoffee/khor/wiki">Wiki</a>
</p>

<p align="center">
  <a href="CHANGELOG.md"><img alt="Version 2.9.2" src="https://img.shields.io/badge/version-2.9.2-252b32"></a>
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-252b32"></a>
  <img alt="macOS 14.4 or later" src="https://img.shields.io/badge/macOS-14.4%2B-252b32">
  <img alt="No trackers" src="https://img.shields.io/badge/trackers-none-d4147d">
  <img alt="Three.js r158" src="https://img.shields.io/badge/three.js-r158-00a6c7">
</p>

<p align="center">
  <img src="docs/readme/scene-day.jpg" width="820" alt="Morning haze over the Dubai skyline, with hammour and a sea turtle in clear shallow water">
  <br><sub>A hazy Dubai morning. The fish below are following the cursor.</sub>
</p>

<p align="center"><b>Khor (خور, “creek”) is a free, open-source live 3D wallpaper for Mac, made by <a href="https://hatemsoliman.dev">Hatem Soliman</a>.</b><br>The Dubai skyline stands across clear Gulf water behind your desktop icons, and the fish notice you.</p>

## The trailer

<p align="center">
  <a href="https://khor.hatemsoliman.dev/trailer.mp4"><img src="docs/readme/trailer-poster.jpg" width="820" alt="Khor trailer: dawn to night over the Gulf, with the fish, the flamingos, a whale shark and National Day fireworks. Click to play."></a>
  <br><sub>▶ <a href="https://khor.hatemsoliman.dev/trailer.mp4">Watch the 45-second trailer</a> or <a href="https://khor.hatemsoliman.dev/intro.html">play it live in your browser</a>, rendered by the scene itself.</sub>
</p>

Khor (خور) means creek. Khor puts the Gulf behind your desktop icons: clear shallow water in front, and
the Dubai skyline standing 4.5 km away across the bay, at real scale and softened by coastal haze.
The sky follows the real sun over Dubai. The moon's phase comes from the Hijri calendar.
The wildlife notices you. Coding calms the water, music starts the fountain, a finished Claude Code task
makes a hammour leap, and four errors in a row bring a sandstorm.

<p align="center">
  <img src="docs/readme/scene-night.jpg" width="820" alt="UAE National Day night: the Burj lit up, fireworks and the city mirrored in the Gulf">
  <br><sub>UAE National Day night: the Burj lights up and fireworks reflect in the Gulf.</sub>
</p>

<details>
<summary><b>Contents</b></summary>

- [What it does](#what-it-does)
- [How it looks real](#how-it-looks-real)
- [How it works](#how-it-works)
- [Your privacy](#your-privacy)
- [Download and install](#download-and-install)
- [Build from source](#build-from-source)
- [Install safely and uninstall](#install-safely-and-uninstall)
- [Connect your dev tools](#connect-your-dev-tools)
- [Your own meme sounds](#your-own-meme-sounds)
- [Run the scene in a browser](#run-the-scene-in-a-browser)
- [Deploy your own demo](#deploy-your-own-demo)
- [Project structure](#project-structure)
- [Contributing](#contributing)
- [Licence and credits](#licence-and-credits)

</details>

## What it does

| | |
|---|---|
| **Cursor** | Fish follow it slowly, ripples spread on the surface, and the camera shifts with a little parallax. |
| **Flick** | A fast cursor flick scatters nearby fish. The shy dugong swims off if you come close. |
| **Feeding** | Press <kbd>⌃</kbd><kbd>⌥</kbd><kbd>F</kbd> (or use the menu) to throw food where the cursor is. It lands with a plop and the fish and shrimp race to it. Desktop clicks can feed too, if you turn that on: it's off by default because on recent macOS a desktop click also hides your windows. |
| **App moods** | Coding: calm, slower water. Chat apps: busy, darting fish. Finder: the fish swim up to say hi. |
| **Music** | After 8 seconds of audio played on this Mac, the fish dance to the bass and the fountain show starts. This works with any player: Spotify, Apple Music, or YouTube Music in Arc, Safari or Chrome. |
| **Calls** | When the microphone is in use, the scene goes quiet and the meme sounds are muted. |
| **Idle** | After 5 minutes, the lights dim and the fish sleep on the sand. |
| **Claude Code** | Done: victory sound, a fish leaps, the falcon swoops. Waiting: the fish line up and blow bubbles. |
| **Sounds** | An original sound set, synthesised from scratch with a Gulf palette: oud and qanun phrases in maqam Hijaz, darbuka and daf, a ney, a dhow horn, the clink of a finjan coffee cup, a falcon's cry and the iftar cannon. Each situation has its own. |
| **Shell error streaks** | With the zsh hook, failed commands play short meme sounds that get longer. From the fourth in a row (you can change this), a long meme and a sandstorm. One successful command ends the streak, with fireworks if it was a long one. |
| **Git commits** | With the post-commit hook, flamingos take off. |
| **Menu-bar controls** | Mood override, feed the fish, summon the whale shark, falcon, flamingos or fireworks, test events, mute, beat sync, pause and open at login. |
| **Sea life** | Real Gulf species at natural sizes: hammour (orange-spotted grouper), sheri (spangled emperor), safi (rabbitfish), the Arabian angelfish, kanaad (kingfish) and a school of ooma (sardines), plus sea turtles, a dugong grazing seagrass, jellyfish, shrimp and a rare whale shark. |
| **Above water** | Flamingos on a sandbar, a flamingo flock and a falcon flying past, dhows and abras. |
| **Special days** | UAE National Day, Commemoration Day, Flag Day, New Year's Eve, Ramadan with the iftar cannon at sunset, Arafat Day, both Eids, Islamic New Year and Mawlid, plus summer sandstorms. |

## How it looks real

- **Scale:** everything is in metres: the Burj Khalifa is 828 m tall and 4.6 km away, with haze tuned to that distance.
- **Sky:** a physically based (Preetham) sky lit by the real sun over Dubai, plus a twilight afterglow, stars and a moon in its real phase.
- **Water:** a planar mirror reflects the actual scene. It's clear close to you and reflective further out, with ripples where your cursor moves.
- **Underwater:** sunlight caustics on the sand and fish, and colour absorption with depth, as in real seawater, where reds disappear first.
- **City:** glass towers reflect the sky by day and light up window by window at dusk.
- **Camera finish:** bloom on bright lights, filmic tone mapping, slight lens fringing at the edges, a vignette and grain.

## How it works

A small Swift menu-bar app puts a borderless, click-through window at desktop level on every screen, under your icons.
Each window hosts a WebKit view that runs the Three.js scene from a private `desk://` scheme.
The app passes the scene small messages: cursor position, desktop clicks, the app in front, mic in use, idle time, battery, and audio loudness.
Tools reach it through a port that only this Mac can use (`127.0.0.1:47823`).
When the desktop is fully covered, or you pause it from the menu, rendering stops.

## Your privacy

- No account, no analytics. One recurring network check (at launch and every 20 minutes): Dubai's real weather from [Open-Meteo](https://open-meteo.com) (CC BY 4.0), sent with Dubai's coordinates, never yours. Switch it off with **Live Dubai weather** in the menu. The only other request is a version check to GitHub, sent only when you click **Check for updates…**: it never downloads or installs anything.
- It never reads keystrokes. It reads the cursor position, the bundle ID and name of the app in front, whether the microphone is in use, and how long since your last input.
- **System audio:** after you allow System Audio Recording, Khor measures loudness and bass about 30 times a second while it runs. Nothing is recorded or stored. Pausing the scene stops the audio tap.
- **zsh hook:** it sends only `error` or `success`, never the command you ran.
- **Desktop clicks:** to tell a desktop click from a click in an app, it checks window positions on screen. It never reads window contents or titles.
- **Your files:** your sounds and debug snapshots stay in `~/Library/Application Support/Khor`.

The full [Privacy Policy](https://khor.hatemsoliman.dev/privacy) and [Terms of Use](https://khor.hatemsoliman.dev/terms) are on the site, in plain language.

## Download and install

You need a Mac with Apple silicon on macOS 14.4 or later. No Terminal, no git, no account.

1. **[Download Khor.zip](https://github.com/CodeNKoffee/khor/releases/latest/download/Khor.zip)** and open it from your Downloads.
2. Drag **Khor** into **Applications**, then open it.
3. **First time only:** macOS says it can't verify the developer, because Khor is free and isn't distributed through Apple's paid program. Go to **System Settings → Privacy & Security**, scroll down, and click **Open Anyway**. macOS may ask for your password or Touch ID to confirm.
4. A short intro plays: a tour of the scene from dawn to night, ending on where everything is. **Skip intro** jumps straight to the end. After that, look for **خور** (the Khor icon) **in your menu bar**. Choose **Play intro** there to watch it again.

**Quit it and want it back?** Khor has no Dock icon: open it from **Launchpad**, **Spotlight** (<kbd>⌘</kbd> <kbd>Space</kbd>, "Khor") or **Applications**, like any app. Choose **Open at login** in the Khor menu to start it with your Mac.

Each release is built on GitHub's own Mac runners from this repository's source code, by [`release.yml`](.github/workflows/release.yml). It comes with a SHA-256 checksum and a [build provenance attestation](https://docs.github.com/actions/security-for-github-actions/using-artifact-attestations). To check a download:

```bash
gh attestation verify Khor.zip --repo CodeNKoffee/khor
```

Step by step, with copy buttons: [khor.hatemsoliman.dev/install](https://khor.hatemsoliman.dev/install).

## Build from source

You need Apple's command line tools (`xcode-select --install`, which includes git) and macOS 14.4 or later. No paid Apple Developer account: the app is signed ad hoc, which is enough to run it on your own Mac.

```bash
git clone https://github.com/CodeNKoffee/khor.git
cd khor
./build.sh install   # builds Khor.app, copies it to Applications and launches it
```

Look for خور in the menu bar. From there you can pause, mute, test events, change when the long meme plays, preview special days, and turn on Open at login.
On first launch macOS asks for System Audio Recording. Ad-hoc builds get a new signature every time, so it may ask again after you rebuild.

## Install safely and uninstall

- **Official downloads only:** get Khor from the site or this repository's Releases, and verify it with the attestation if you like. Never run a `Khor.app` someone sends you by message or email.
- **No special access:** Khor never asks for your password and checks Dubai's weather online at launch and every 20 minutes, which you can switch off, and looks for a newer release only when you click **Check for updates…**. macOS may ask for your password once, when you click Open Anyway. After that, Khor asks at most for System Audio Recording, and for Open at login if you choose it.
- **Clean removal:** `./hooks/uninstall.sh` takes everything out, including the hooks, and backs up each file it edits first.

The full guide, including how it's built with UAE law in mind, is in the wiki: [Safety and Installation](https://github.com/CodeNKoffee/khor/wiki/Safety-and-Installation).

## Connect your dev tools

One script sets up everything it safely can. It backs up each file before changing it and is safe to run again:

```bash
./hooks/install-hooks.sh
```

- **Installs** `~/.khor/bin/khor-event`, a tiny wrapper around `curl`.
- **Claude Code:** adds the Stop (done) and Notification (waiting) hooks to `~/.claude/settings.json`, unless they're already there.
- **zsh:** adds a block to `~/.zshrc` that sends `error` when a command fails and `success` when one works. Ctrl-C isn't counted.
- **git:** prints how to copy `hooks/git-post-commit` into a repository, so flamingos take off on each commit.

Prefer to do it by hand? Add these hooks to `~/.claude/settings.json` (also in [hooks/claude-code-hooks.json](hooks/claude-code-hooks.json)):

```json
{
  "hooks": {
    "Stop": [{ "hooks": [{ "type": "command", "command": "curl -s -m 1 http://127.0.0.1:47823/event/done >/dev/null 2>&1 || true" }] }],
    "Notification": [{ "hooks": [{ "type": "command", "command": "curl -s -m 1 http://127.0.0.1:47823/event/waiting >/dev/null 2>&1 || true" }] }]
  }
}
```

Anything can send events, and requests from web pages are refused:

```bash
curl -s http://127.0.0.1:47823/event/done
curl -s http://127.0.0.1:47823/event/waiting
curl -s http://127.0.0.1:47823/event/error      # adds to the error streak
curl -s http://127.0.0.1:47823/event/success    # ends a streak (fireworks if it was long)
curl -s http://127.0.0.1:47823/event/commit     # flamingos take off
curl -s http://127.0.0.1:47823/event/iftar      # the iftar cannon
curl -s http://127.0.0.1:47823/event/whale-shark   # also falcon, flamingos, fireworks, feed
curl -s http://127.0.0.1:47823/event/reset      # clears the streak
curl -s http://127.0.0.1:47823/event/snapshot   # saves snapshot-N.jpg of each screen
```

## Your own meme sounds

Menu → **Open sounds folder**, then drop in clips named `done`, `waiting`, `error-1`, `error-2`, `error-3`, `error-long`, `streak-broken`, `git-commit` and `iftar-cannon` (mp3, m4a, wav, aiff or caf).
Any other event name you send plays a clip with that name, so `khor-event airhorn` plays `airhorn.mp3`.
The browser demo has its own synthesised sounds: they start after your first click or key press, and `x` turns them on or off.
Until you do, Khor's own built-in sounds play: an original set synthesised with a Gulf palette (oud, darbuka, daf, ney, a dhow horn, a finjan clink). Only use clips you have the right to use.

## Run the scene in a browser

```bash
python3 -m http.server 8765 --directory web
```

- `http://127.0.0.1:8765/` is the landing page: the live scene with an **Esc** hint. Esc brings in the info page.
- `http://127.0.0.1:8765/wallpaper.html` is the bare scene with the test keys on screen.

Add `?time=21:00` or `?theme=nye` to preview a moment. The keys: `1` done, `2` waiting, `3` error, `4` long error, `o` success, `g` commit, `i` iftar cannon, `m` music, `c` call, `s` sleep, `f` Finder, `v` code, `b` chat, `k` whale shark, `j` falcon, `y` flamingos, `w` fireworks, `n` night, `d` day, `t` special days.

The landing page uses [Dubai Font](https://www.dubaifont.com). Install it on your Mac to see it locally. To host it, put the files in `web/fonts/` as `Dubai-Light`, `Dubai-Regular`, `Dubai-Medium` and `Dubai-Bold` (`.woff2` or `.ttf`), if the licence allows web use. Otherwise the page falls back to the system font.

## Deploy your own demo

The demo is static. On Vercel, import the repo: [vercel.json](vercel.json) serves `web/` with a strict content security policy (scripts and styles from the site only, no inline code).
Any static host works if you serve the `web` folder.

## Project structure

```
build.sh                 build and install the Mac app
mac/Info.plist
mac/Sources/             Swift menu-bar app
  AppDelegate.swift      windows, cursor and clicks, dev events, menu
  WallpaperWindow.swift  desktop-level window and the desk:// scheme
  AudioTap.swift         system-audio loudness and bass (Core Audio process tap)
  SystemWatch.swift      app in front, mic in use, idle, battery
  EventServer.swift      the 127.0.0.1:47823 listener
  SoundBoard.swift       your clips, or Khor's built-in sounds
web/
  index.html, site.css   landing page (scene plus the Esc info layer)
  install.html           step-by-step install guide
  intro.html             the first-launch intro, and the trailer when recorded
  wallpaper.html         the scene the Mac app loads
  js/main.js             renderer, sky, light, moods, loop
  js/water.js            reflective sea
  js/city.js             skyline, landmarks and boats
  js/life.js             wildlife and swimming
  js/fish.js             Gulf fish species: outlines, fins, markings
  js/fx.js               food, splashes, fireworks, fountain, sandstorms
  js/underwater.js       caustics and depth absorption
  js/post.js             bloom and the camera finish
  js/calendar.js         sun, moon and special days
  js/intro.js            the intro's timeline: clock, camera, wildlife, titles, Skip
  js/wordmark.js         the خور wordmark's strokes (generated)
  vendor/                Three.js r158 and the add-ons it needs (MIT)
hooks/                   install-hooks.sh, uninstall.sh, the git post-commit hook, Claude Code hook settings
scripts/                 khor-event, the wiki publisher, make-icon.py (icons, banners, wordmark),
                         make-sounds.py (the sound set), make-trailer.py (records the trailer)
.github/workflows/       ci.yml checks every pull request; release.yml builds the downloadable Khor.zip
docs/wiki/               the user guide (published to the GitHub wiki)
```

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md). Small, local and light on the machine is the rule.

## Licence and credits

[MIT](LICENSE) © Hatem Soliman. Three.js and its add-ons are MIT (see `web/vendor/THREE-LICENSE`).
The sky model is the Preetham sky from the three.js examples. The water's mirror technique is adapted from the three.js `Water` example.
The sun position follows the SunCalc approach. Dubai Font is not included; get it from its official site.
The خور wordmark and Khor's icons are original, drawn from geometric strokes by `scripts/make-icon.py` with no font,
so no typeface licence applies. They are released under the same MIT licence as the code.
Khor is an independent project. It isn't affiliated with or endorsed by the Government of Dubai or its tourism bodies, and it uses none of their logos or marks.
