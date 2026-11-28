# Contributing to Khor

| | |
|---|---|
| Live app | [khor.hatemsoliman.dev](https://khor.hatemsoliman.dev) |
| Repository | [github.com/CodeNKoffee/khor](https://github.com/CodeNKoffee/khor) |
| User guide | [Wiki](https://github.com/CodeNKoffee/khor/wiki) |
| Report a bug | [New bug report](https://github.com/CodeNKoffee/khor/issues/new?template=bug_report.md) |
| Suggest a feature | [New feature request](https://github.com/CodeNKoffee/khor/issues/new?template=feature_request.md) |
| Open issues | [Issues](https://github.com/CodeNKoffee/khor/issues) · [good first issues](https://github.com/CodeNKoffee/khor/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22) |
| Pull requests | [Pull requests](https://github.com/CodeNKoffee/khor/pulls) |
| Security problem | [Report privately](https://github.com/CodeNKoffee/khor/security/advisories/new), never in a public issue |
| What changed | [CHANGELOG.md](CHANGELOG.md) · [Releases](https://github.com/CodeNKoffee/khor/releases) |
| Licence | [MIT](LICENSE) |
| Maintainer | [Hatem Soliman](https://hatemsoliman.dev) |

Thanks for helping. Khor is small on purpose, and we want to keep it that way.

## Ground rules

- **Local only.** No analytics, trackers, accounts or network calls. The only listener is the hook port on `127.0.0.1`.
- **No personal data.** Never commit real names, emails, sound clips you don't own, or screenshots of your own desktop.
- **Light on the machine.** A wallpaper runs all day. New effects must keep 30 fps on a base MacBook Air and pause when hidden.
- **Respectful calendar.** Holidays are celebrated, never mocked. Solemn days (like Commemoration Day) get quiet effects only.

## Ways to help

- New creatures or landmarks (low-poly, built from primitives, no downloaded models).
- More app bundle IDs for the moods in `web/js/main.js` (`MOODS`).
- Holidays for other countries in `web/js/calendar.js`.
- Testing on different Macs and macOS versions, and reporting what breaks.
- Better wiki pages in `docs/wiki/`.

## Local setup

1. [Fork the repo](https://github.com/CodeNKoffee/khor/fork) and clone your fork.
2. Preview the scene in a browser:
   ```sh
   python3 -m http.server 8765 --directory web
   ```
   Open `http://127.0.0.1:8765/wallpaper.html` for the scene with test keys, or `/` for the landing page.
3. Build the Mac app (needs `xcode-select --install`):
   ```sh
   ./build.sh
   ```
4. Check how it looks on your real desktop with `curl -s http://127.0.0.1:47823/event/snapshot`. The image lands in `~/Library/Application Support/Khor/`.

## Change checklist

- [ ] The browser preview loads with no console errors.
- [ ] The Mac app builds with `./build.sh` (CI checks this too).
- [ ] New effects pause when the wallpaper is hidden and respect the call mood (silent).
- [ ] User-facing changes are described in `docs/wiki/`.
- [ ] One line added under **Unreleased** in [CHANGELOG.md](CHANGELOG.md).
- [ ] Screenshots in `docs/readme/` are refreshed if how it looks changed.

## Style

- Plain JavaScript modules and Swift. No build step for the web scene.
- Small files with one job. Config stays out of logic.
- Comments explain why, not what.
- Copy is short and plain. Name things the way users do.

## Versions and tags

- We use [semantic versioning](https://semver.org): `MAJOR.MINOR.PATCH`.
- Each release gets one annotated tag (`v2.0.0`), a matching section in [CHANGELOG.md](CHANGELOG.md) and a GitHub release.
- Contributors only add lines under **Unreleased**. The maintainer moves them into a version when releasing.
