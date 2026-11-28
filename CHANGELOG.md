# Changelog

All notable changes to Khor are listed here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [semantic versioning](https://semver.org).

## [Unreleased]

## [2.0.0] - 2026-11-28

A rebuild with a photographic look and a new landing page. The old 1.0 code stays in history at `v1.0.0`.

### Added
- Real-scale scene in metres with the skyline 4.5 km away, a physically based sky, twilight afterglow, moon phases from the Hijri calendar, coastal haze, bloom, lens fringing and grain.
- Reflective sea that mirrors the scene, with clear shallows, cursor ripples, caustics and depth absorption underwater.
- Swimming done by bending each fish's spine in the shader. Seagrass meadow for the shy dugong. Whale shark cameos, a flamingo flock and falcon swoops.
- Landing page: the live scene with an Esc hint that fades to a one-screen info page. Uses the teal and magenta palette and Dubai Font when available.
- `snapshot` event that saves an image of each screen, for debugging.
- Preview any special day from the menu.

### Changed
- The hook port is now `127.0.0.1:47823`, and events are sent with `curl` (see the README). `khor-event` and the git and zsh hook installer are gone.
- Sounds now live in `~/Library/Application Support/Khor/sounds`, and built-in Mac sounds play as placeholders.
- Beat sync now uses a Core Audio process tap. It runs while the scene runs and stops when you pause it.
- The Mac app builds with `./build.sh`. The demo homepage is the landing page, and the bare scene is `wallpaper.html`.

### Removed
- The iftar cannon, the mood override menu and the `~/.khor` config file.

## [1.0.0] - 2026-11-28

### Added
- Live 3D wallpaper: the Dubai skyline (Burj Khalifa, Burj Al Arab, Emirates Towers, Dubai Frame, Museum of the Future) above a cutaway aquarium.
- Sea life: hammour, sea turtles, a dugong, jellyfish, shrimp and a whale shark cameo. Above water: flamingos, a falcon, dhows and abras.
- Cursor parallax, fish that follow the cursor, scatter on a flick and race for food on a desktop click, plus ripples.
- Sleep mode after two minutes without input.
- App moods for coding, chat, music, calls (including microphone in use) and Finder.
- Burj fountain synced to system audio in the music mood, through ScreenCaptureKit.
- Hooks for Claude Code (done, waiting), zsh (error streaks from the fourth error) and git commits, through `khor-event` on `127.0.0.1:47017`.
- Real sun and moon over Dubai. UAE National Day, Commemoration Day, New Year, Ramadan with the iftar cannon, Eid, Egyptian holidays and summer sandstorms.
- Custom sound clips from `~/.khor/sounds`, with built-in placeholder tones.
- Menu-bar app with mood override, summon, test events, mute, beat sync, pause and open at login.
- Browser demo with SEO tags, a strict content security policy and no trackers.
- User guide in the GitHub wiki, sourced from `docs/wiki/`.

[Unreleased]: https://github.com/CodeNKoffee/khor/compare/v2.0.0...HEAD
[2.0.0]: https://github.com/CodeNKoffee/khor/compare/v1.0.0...v2.0.0
[1.0.0]: https://github.com/CodeNKoffee/khor/releases/tag/v1.0.0
