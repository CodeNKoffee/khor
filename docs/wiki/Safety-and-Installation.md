# Safety and Installation

## Install safely

The same steps, with copy buttons, are at [khor.hatemsoliman.dev/install](https://khor.hatemsoliman.dev/install).

- **Get it from the source only.** Khor ships as source code from [github.com/CodeNKoffee/khor](https://github.com/CodeNKoffee/khor), which you build yourself. There's no official prebuilt app. Never run a `Khor.app` that someone sends you.
- **Read before you run.** `build.sh`, `hooks/install-hooks.sh` and `hooks/uninstall.sh` are short shell scripts. Skim them first.
- **No admin rights.** Nothing asks for your password. The app installs to `~/Applications`.
- **Signed on your Mac.** The build is signed ad hoc on your Mac. Because you built it yourself, macOS doesn't quarantine it.
- **Two permission prompts at most:**
  - **System Audio Recording**, for beat sync. Turn it off with **Beat sync with music** in the menu.
  - **Open at login**, only if you ask for it.
- **Nothing leaves your Mac.** No account, no analytics, no network calls. The only listener is `127.0.0.1:47823`, and it refuses requests from web pages.

## What the hook installer changes

| File | Change | Backup |
|---|---|---|
| `~/.khor/bin/khor-event` | New file | n/a |
| `~/.claude/settings.json` | Adds two hooks, unless already there | `settings.json.bak-khor` |
| `~/.zshrc` | Appends a block marked `# >>> khor >>>` | `.zshrc.bak-khor` |

## Uninstall

```bash
./hooks/uninstall.sh
```

It asks first, then removes:
- `Khor.app`
- its preferences
- `~/Library/Application Support/Khor` (your sounds and snapshots)
- `~/.khor`
- the zsh block
- Khor's Claude Code hooks

Each file it edits is backed up first. If Khor still appears under System Settings → General → Login Items, remove it there.

## Built with UAE law in mind

This is how the project is designed. It isn't legal advice.

- **Personal data:** Khor collects and sends none, in the spirit of the UAE Personal Data Protection Law (Federal Decree-Law No. 45 of 2021). Everything it reads stays on your Mac and isn't stored, apart from the files you add.
- **No official marks:** Khor uses no government logos, emblems or brand marks, and doesn't claim any endorsement. The "not yet earned" badge on the site is an original drawing. Using official emblems or presenting a project as government-backed without permission can breach UAE trademark and cybercrime laws (Federal Decree-Laws No. 36 and No. 34 of 2021).
- **Respect for national and religious days:** the UAE flag colours appear only on national days and are treated with respect. Commemoration Day is quiet, with no fireworks. Ramadan and Eid are celebrated, never mocked.
- **Your content is your responsibility:** sound clips you add must be yours to use, and must not offend public morals, religions or people.
- **Dubai Font:** not included. Get it from its official site and follow its licence.
