<a href="https://khor.hatemsoliman.dev">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/banner-dark.png">
    <img alt="khor, خور: your desktop becomes a Dubai creek that reacts to your work" src="docs/readme/banner-light.png">
  </picture>
</a>

<p align="center">
  <a href="https://khor.hatemsoliman.dev"><b>Open the demo</b></a> ·
  <a href="#build-and-run">Build for your Mac</a> ·
  <a href="#deploy-your-own-demo">Deploy</a> ·
  <a href="https://github.com/CodeNKoffee/khor/wiki">Wiki</a>
</p>

<p align="center">
  <a href="CHANGELOG.md"><img alt="Version 1.0.0" src="https://img.shields.io/badge/version-1.0.0-141414"></a>
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-141414"></a>
  <img alt="macOS 14 or later" src="https://img.shields.io/badge/macOS-14%2B-141414">
  <img alt="No trackers" src="https://img.shields.io/badge/trackers-none-F26A1B">
  <img alt="Three.js r160" src="https://img.shields.io/badge/three.js-r160-6B6B6B">
</p>

<p align="center">
  <img src="docs/readme/hero-feed.gif" width="640" alt="Clicking the desktop drops food and the hammour race for it">
  <br><sub>Click your desktop. The hammour race for dinner.</sub>
</p>

## The trailer

Khor (خور) means creek. Dubai Creek is where the abras cross.
Khor puts that creek behind your desktop icons: the Dubai skyline above, a cutaway aquarium below.
It watches what you do. Coding turns the water calm and blue. Spotify brings the night and the Burj fountain dances to your music.
Claude Code finishing a task sets off fireworks. Four failed commands in a row and a storm rolls in.

<table>
  <tr>
    <td width="50%"><img src="docs/readme/follow-scatter.gif" alt="Fish follow the cursor, then scatter on a fast flick"><br><b>They follow you.</b> Flick the cursor and they scatter.</td>
    <td width="50%"><img src="docs/readme/fountain.gif" alt="The Burj fountain at night in the music mood"><br><b>Spotify mood.</b> Night falls and the Burj pulses to your music.</td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/readme/error-streak.gif" alt="An error streak darkens the sky until a success clears it"><br><b>Error streaks.</b> From the fourth error, it escalates. One green run clears it.</td>
    <td width="50%"><img src="docs/readme/national-day.gif" alt="Fireworks over the Burj on UAE National Day"><br><b>Real calendar.</b> National Day, Ramadan, Eid, New Year and Egyptian holidays.</td>
  </tr>
</table>

<details>
<summary><b>Contents</b></summary>

- [What it does](#what-it-does)
- [Gallery](#gallery)
- [How it works](#how-it-works)
- [Your privacy](#your-privacy)
- [How it's built](#how-its-built)
- [Build and run](#build-and-run)
- [Connect your dev tools](#connect-your-dev-tools)
- [Run the scene in a browser](#run-the-scene-in-a-browser)
- [Deploy your own demo](#deploy-your-own-demo)
- [Project structure](#project-structure)
- [Regenerating the media](#regenerating-the-media)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [Licence and credits](#licence-and-credits)

</details>

## What it does

| | |
|---|---|
| **Cursor** | Parallax camera. Fish drift after the cursor and scatter on a flick. |
| **Clicks** | A click on the bare desktop sends out a ripple and drops food. |
| **Sleep** | After two minutes without input, the lights dim and the fish rest. |
| **App moods** | Coding: calm blue. Chat: busy water and extra abras. Spotify: night and the fountain. Calls or microphone: silence. Finder: fish at the glass. |
| **Beat sync** | The fountain and the Burj lights follow your real system audio. |
| **Dev hooks** | Claude Code done or waiting, git commits, and escalating shell error streaks. |
| **Sea life** | Hammour, sea turtles, a dugong, jellyfish, shrimp and a rare whale shark. |
| **Above water** | Flamingos on the sandbar, a falcon flyby, dhows and abras. |
| **Sky** | The real sun and moon over Dubai, computed on your Mac. |
| **Calendar** | UAE National Day, Commemoration Day, New Year, Ramadan with the iftar cannon, Eid, Egyptian holidays, summer sandstorms. |
| **Your sounds** | Drop clips named after events into `~/.khor/sounds`. Placeholder tones play until you do. |

## Gallery

<table>
  <tr>
    <td><img src="docs/readme/scene-day.png" alt="Morning over the Dubai skyline with the aquarium below"><br><sub>A November morning. The sun rises in the real east.</sub></td>
    <td><img src="docs/readme/scene-national-day.png" alt="UAE National Day: the Burj in flag colours and fireworks"><br><sub>2 December, 20:45. The Burj wears the flag.</sub></td>
  </tr>
</table>

## How it works

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/how-it-works-dark.png">
  <img alt="Inputs from your Mac go to the Khor menu-bar app, which sends messages to a desktop-level web view running the Three.js scene" src="docs/readme/how-it-works-light.png">
</picture>

A small Swift app places a borderless web view at desktop level, under your icons.
It watches the cursor, the app in front, the microphone and, in the music mood only, system audio.
It passes what it sees to the Three.js scene as small messages.
Hooks reach it through `khor-event`, which calls a port open only to this Mac.

## Your privacy

- No account, no analytics, no network calls.
- It never reads keystrokes. It reads the cursor position, the bundle ID of the app in front, and whether the microphone is in use.
- System audio is read only in the music mood, turned into loudness numbers and never stored.
- Everything you add stays in `~/.khor`. Details are in the [wiki](https://github.com/CodeNKoffee/khor/wiki/Your-Data-and-Privacy).

## How it's built

| Part | Built with |
|---|---|
| 3D scene | [Three.js](https://threejs.org) r160, bundled, plain ES modules, no build step |
| Creatures and landmarks | Low-poly shapes made in code. No downloaded models. |
| Mac app | Swift, AppKit, WebKit, a `khor://` scheme handler |
| Beat sync | ScreenCaptureKit audio, simple band filters, a beat detector |
| Moods | `NSWorkspace` app changes and Core Audio microphone state |
| Hooks | Network.framework listener on the loopback interface |
| Sky | A solar position formula, `Intl` Umm al-Qura dates |

## Build and run

Requires macOS 14 or later and the free command line tools. No Apple Developer account is needed.

```sh
xcode-select --install          # once
git clone https://github.com/CodeNKoffee/khor.git && cd khor
./scripts/build-app.sh
```

Move `build/Khor.app` to **Applications** and open it once with right-click → **Open**.
A fish appears in the menu bar.

This is the first release. If the build or any feature fails on your Mac, please [open a bug report](https://github.com/CodeNKoffee/khor/issues/new?template=bug_report.md) with your macOS version.

## Connect your dev tools

```sh
./hooks/install-hooks.sh
```

This adds Claude Code `Stop` and `Notification` hooks and a zsh hook that reports failed commands.
It backs up each file first. See [Dev Hooks](https://github.com/CodeNKoffee/khor/wiki/Dev-Hooks) to undo it or add git.

## Run the scene in a browser

```sh
python3 -m http.server -d web 8765
```

Open `http://localhost:8765/?debug` and press `h` for the test keys.

## Deploy your own demo

Import the repository in [Vercel](https://vercel.com/new). `vercel.json` serves the `web` folder with strict security headers.
No environment variables are needed.

## Project structure

```
khor/
├── web/                 the scene and the demo site
│   ├── js/main.js       loop, input, moods, events, Mac bridge
│   ├── js/world.js      sky, sea, seabed, skyline, fountain, fireworks
│   ├── js/creatures.js  sea life, birds and boats
│   ├── js/calendar.js   sun, moon, Hijri dates, holidays
│   └── js/audio.js      your clips, or placeholder tones
├── mac/                 the menu-bar app (Swift package)
├── hooks/               Claude Code, zsh and git hook installers
├── scripts/             build script, khor-event, media and docs checks
└── docs/                README media and the wiki source
```

## Regenerating the media

Every image and GIF here is recorded from the real app.

```sh
cd scripts && npm install && node readme-media.mjs
```

It needs `ffmpeg` and `gifsicle`. The diagram source is `scripts/readme/how-it-works.mmd`.

## Roadmap

- Signed, notarised download for people who don't want to build.
- More cities: holidays and landmarks for Cairo and Alexandria.
- Rain on the rare rainy days.
- Per-display scenes that share one renderer.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md), add your change to [CHANGELOG.md](CHANGELOG.md), and report security problems privately as described in [SECURITY.md](SECURITY.md).

## Licence and credits

Code under the [MIT licence](LICENSE). Made by [Hatem Soliman](https://hatemsoliman.dev).

- [Three.js](https://threejs.org), MIT, bundled in `web/js`.
- Banner fonts: [Geist](https://vercel.com/font), [JetBrains Mono](https://www.jetbrains.com/lp/mono/) and [Noto Sans Arabic](https://fonts.google.com/noto/specimen/Noto+Sans+Arabic), all under the SIL Open Font License, licences in `scripts/readme/fonts`.
