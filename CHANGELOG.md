# Changelog

All notable changes to Khor are listed here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [semantic versioning](https://semver.org).

## [Unreleased]

## [2.9.2] - 2026-12-06

### Added
- **Check for updates…** in the menu. Click it and Khor asks GitHub for the newest release number, then tells you whether yours is current. It never checks by itself, and it never downloads or installs anything: if a newer version exists it opens the release page and you replace the app yourself. Privacy page, README, wiki and FAQ updated to say so, in English and Arabic.

## [2.9.1] - 2026-12-05

### Changed
- **A much better whale shark.** New body with a broad flat head, terminal mouth, five gill slits on each side, three back ridges, the real pale stripes and spots, small eyes at the corners of the head, two dorsal fins, long swept pectorals and a tall asymmetric tail.
- **Fish actually eat now.** Each fish (the sardine school aside) opens its mouth, lunges, and draws the pellet in before it disappears, with a small shake of the body and a puff of bubbles. The whale shark drifts over to nearby food and swallows it with a wide, slow gulp.

## [2.9.0] - 2026-12-04

### Changed
- **Dubai time, not your Mac's.** Day, night, the sun, the moon, special days and Ramadan now follow real Dubai time (UTC+4), regardless of your Mac's time zone.
- **Live Dubai weather.** Clouds dim the sun, rain falls, fog thickens the air and real dust storms blow in, from [Open-Meteo](https://open-meteo.com) (CC BY 4.0). The requests carry only Dubai's fixed coordinates, never yours, though Open-Meteo can see your IP address. It is Khor's only network traffic (forecast and air quality, at launch and every 20 minutes) and can be switched off with **Live Dubai weather** in the menu. The old made-up summer sandstorms are gone: dust now comes from real air-quality readings.
- Privacy page, FAQ, README and wiki updated to say so, in English and Arabic.

### Fixed
- The website on phones is lighter: no bloom, 1x pixels, half the frame rate (a quarter while the story page is open), paused when the tab is hidden.
- Touch screens no longer see keyboard hints (Esc, ⌃⌥F and the key list): they get plain icons instead.

## [2.8.1] - 2026-12-01

### Fixed
- A line of browser-preview shortcuts ("Preview · click = food · 1 done · …") could appear along the bottom-left of the wallpaper, behind the Dock, when the cursor stayed still for the first second after launch. The app now tells the page it is running natively from the start, and the line is hidden the moment the app sends its first event.

### Added
- The website's live demo now looks like a desktop: a column of icons (Documents, Projects, Notes) down the right side, and **Khor trailer.mp4**, which opens a Finder-style window playing a 16-second teaser of the intro (`web/trailer-preview.mp4`, about 1 MB, loaded only when clicked). It ends on a card pointing to the download, since the full intro, with the whole scene and its sound, plays the first time Khor opens on a Mac. In Arabic too.
- Documents, Projects and Notes on that desktop open their own small windows: the install guide, FAQ, UAE laws, privacy and terms; the source, wiki, changelog, latest release and bug reports; and a note with the feeding shortcut and the other keys.

### Changed
- The install page's questions and answers open and close smoothly, with a turning chevron and the answer fading in (and plain `<details>` without JavaScript or with reduced motion).

## [2.8.0] - 2026-11-30

### Changed
- Burj Khalifa light shows are now a gradient of the occasion's colours that rolls up the tower in soft waves, showing about two neighbouring colours at a time, instead of the whole tower flashing one colour after another. The Burj Al Arab's sail follows the same gradient.
- More detail on the Burj Khalifa: setbacks that spiral round the three wings, bands at the service floors, stainless fins down each wing, lattice rings on the spire, a podium, and red aviation lights at night.

### Added
- The website names its author (Hatem Soliman) on every page and has a Questions and answers section, with structured data for search engines and AI answers.
- A link bar along the bottom of the live demo (Install, FAQ, Privacy, Terms, UAE laws, Source, Visit Dubai), and a table of the UAE federal decree-laws Khor follows on the install page, in English and Arabic.

## [2.7.0] - 2026-11-29

### Added
- A first-launch intro in place of the welcome alert: a 45-second tour of the live scene from dawn to night, with the fish, the flamingos, the falcon, a whale shark and National Day fireworks, ending on where Khor lives and an "Open at login" choice. **Skip intro** (or Esc) goes straight to the end, and **Play intro** in the menu plays it again. The same intro runs on the website at `/intro.html`.
- A trailer, recorded frame by frame from the intro with the scene's own sounds (`web/trailer.mp4`, made by `scripts/make-trailer.py`).

- The website in English and Arabic: a switcher at the top of every page turns the landing page and install guide fully Arabic, right to left. The privacy and terms pages get an Arabic summary, with the English text kept as the binding version. The choice is remembered, and `?lang=ar` links straight to Arabic.
- The intro, the trailer and the welcome card are bilingual, with each title in English and Arabic.
- Control-Option-F feeds the fish in the browser demo too, the same combination as the Mac app, so feeding never collides with ordinary keys.

### Changed
- The website favicon, touch icons and README banners use the خور wordmark instead of the old fish icon and font-drawn title. The wordmark's curves are drawn without the hairline seams they had before.

## [2.6.0] - 2026-11-29

### Added
- Real Gulf fish at natural sizes, each with its own body outline, rayed fins grown from the body, painted markings, scales and eyes: hammour (orange-spotted grouper), sheri (spangled emperor), safi (rabbitfish), the Arabian angelfish, kanaad (kingfish) and a school of ooma (sardines) that moves as one and scatters from the cursor and the whale shark.
- An original sound set, synthesised from scratch with a Gulf palette (oud and qanun in maqam Hijaz, darbuka, daf, ney, a dhow horn, a finjan clink, a falcon's cry, the iftar cannon). Every situation sounds different, including summons and feeding. The website and the app use the same clips; your own clips still take priority. `scripts/make-sounds.py` makes them.
- Feed the fish from anywhere with Control-Option-F, at the cursor. It needs no extra permission and Khor sees no other keys.

### Changed
- Burj Al Arab is modelled properly: two glass wings in a V meeting at the mast, the white fabric sail, X-braced exoskeleton trusses, the helipad, the sky restaurant and its island.
- New app icon: Khor's own night skyline under a white خور wordmark, hand-built from geometric strokes. The menu-bar icon is the same wordmark.
- Feeding by desktop click is now opt-in (**Feed with desktop clicks**), because on recent macOS a desktop click also hides your windows.

## [2.5.0] - 2026-11-29

### Added
- A real app icon, and a first-launch welcome that explains where Khor lives and offers to start it with your Mac. Opening Khor while it runs shows its menu.
- Feeding you can see: food is thrown from the shore, arcs out, lands with a plop and sinks, and the fish race to it.
- Privacy Policy and Terms of Use pages, in plain language, with reference to the UAE Personal Data Protection Law and cybercrime law.
- UAE Flag Day and Arafat Day.
- `scripts/make-icon.py` draws the icon (an original design).

### Changed
- Day and night follow your Mac's own clock, wherever you are.
- Sea life stays visible after dark, lit softly by the moon and the promenade, so night-time summons and events can be seen.
- A summoned whale shark and flamingo flock appear right away instead of entering from far off-screen.
- Burj Al Arab stands in its own gap in front of the skyline, in a brighter finish, and is floodlit at night.
- `./build.sh install` installs into `/Applications`, so Khor shows up in Launchpad and Spotlight.
- The site's links are tidy equal-width tiles, and the install guide has a side menu, a download card and a "Start it again" section.

### Removed
- Egyptian holidays and Sham El-Nessim: Khor is about the UAE. Islamic days observed in both countries stay.

## [2.4.0] - 2026-11-28

### Added
- One-click download: each GitHub release now includes `Khor.zip`, built on GitHub's Mac runners from the source, with a SHA-256 checksum and a build provenance attestation. No Terminal or git needed.
- The site's **Download for Mac** dialog and the install guide walk through download, Applications, the one-time Open Anyway step and the menu-bar fish. Building from source moves to its own developer section.

### Changed
- New name: **Khor – Dubai Creek Live Wallpaper**, across the site, the README and search metadata. The Arabic name خور is set in Dubai's typeface when installed.
- A fresh README banner and screenshots from the 2.x scene.

## [2.3.0] - 2026-11-28

### Added
- Install guide at `/install`: requirements, five steps, what the hook installer changes, what Khor reads and never reads, safety, uninstall, and trust and compliance notes. Every command has a copy button.
- "Get Khor for Mac" now shows the steps and the exact command before anything is copied. A toast confirms what was copied, and if copying fails it selects the command for you.

### Changed
- The recognition badge is now an empty, hatched "official mark" slot. It shows an official mark only if we're given written permission.

## [2.2.0] - 2026-11-28

### Added
- Sounds on the website: synthesised in the browser, unlocked by your first click or key, with `x` to mute. Silent in the call mood.
- A "Recognition: not yet earned" badge on the landing page, an original mark with a tooltip about bringing Khor to the Government of Dubai's attention. No official logos are used.
- `hooks/uninstall.sh`: removes the app, its data, `khor-event`, the zsh block and Khor's Claude Code hooks, with backups.
- Wiki: Safety and Installation, with what each script changes, how to uninstall, and notes on UAE law.

## [2.1.0] - 2026-11-28

Brings back everything from 1.0 that 2.0 left out.

### Added
- The iftar cannon: during Ramadan it fires at real sunset over Dubai, with a muzzle flash, smoke over the beach and a boom (`iftar-cannon` clip).
- `hooks/install-hooks.sh`: installs `~/.khor/bin/khor-event`, the Claude Code hooks and the zsh error-streak hook, backs up each file, and is safe to run again.
- zsh `success` ends an error streak, with fireworks and a falcon after a long one (`streak-broken` clip).
- Git commits send flamingos flying through `hooks/git-post-commit` (`git-commit` clip).
- Menu: Mood override, Feed the fish, Summon (whale shark, falcon, flamingos, fireworks), more test events and Beat sync with music.
- Any other event name plays a matching clip from the sounds folder.
- 1.0 event names still work (`claude-done`, `claude-waiting`, `git-commit`, `success`, `whale-shark` and others).
- CI: on every pull request it checks the web scene (syntax, CSP safety, missing files) and builds the Mac app. Dependabot keeps the pinned actions up to date.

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
- The `~/.khor/config.json` settings file (the menu covers it). The iftar cannon and mood override came back in 2.1.0.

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

[Unreleased]: https://github.com/CodeNKoffee/khor/compare/v2.9.2...HEAD
[2.9.2]: https://github.com/CodeNKoffee/khor/compare/v2.9.1...v2.9.2
[2.9.1]: https://github.com/CodeNKoffee/khor/compare/v2.9.0...v2.9.1
[2.9.0]: https://github.com/CodeNKoffee/khor/compare/v2.8.1...v2.9.0
[2.8.1]: https://github.com/CodeNKoffee/khor/compare/v2.8.0...v2.8.1
[2.8.0]: https://github.com/CodeNKoffee/khor/compare/v2.7.0...v2.8.0
[2.7.0]: https://github.com/CodeNKoffee/khor/compare/v2.6.0...v2.7.0
[2.6.0]: https://github.com/CodeNKoffee/khor/compare/v2.5.0...v2.6.0
[2.5.0]: https://github.com/CodeNKoffee/khor/compare/v2.4.0...v2.5.0
[2.4.0]: https://github.com/CodeNKoffee/khor/compare/v2.3.0...v2.4.0
[2.3.0]: https://github.com/CodeNKoffee/khor/compare/v2.2.0...v2.3.0
[2.2.0]: https://github.com/CodeNKoffee/khor/compare/v2.1.0...v2.2.0
[2.1.0]: https://github.com/CodeNKoffee/khor/compare/v2.0.0...v2.1.0
[2.0.0]: https://github.com/CodeNKoffee/khor/compare/v1.0.0...v2.0.0
[1.0.0]: https://github.com/CodeNKoffee/khor/releases/tag/v1.0.0
