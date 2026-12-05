# Safety and Installation

## Install safely

The same steps, with copy buttons, are at [khor.hatemsoliman.dev/install](https://khor.hatemsoliman.dev/install).

- **Official downloads only:** the site, or the Releases page of [github.com/CodeNKoffee/khor](https://github.com/CodeNKoffee/khor). Each `Khor.zip` is built by GitHub from the public source code, and has a checksum and a build attestation (`gh attestation verify Khor.zip --repo CodeNKoffee/khor`). Never run a `Khor.app` that someone sends you.
- **Why "Open Anyway":** Khor is free and isn't notarised through Apple's paid developer program, so macOS asks you to approve it once in System Settings → Privacy & Security. It may ask for your Mac password or Touch ID: that's macOS confirming your choice.
- **Read before you run.** `build.sh`, `hooks/install-hooks.sh` and `hooks/uninstall.sh` are short shell scripts. Skim them first.
- **No admin rights for Khor itself.** Khor never asks for your password. Built from source, it installs to `/Applications` (or `~/Applications` if that folder isn't writable).
- **How it's signed:** the download is built and signed ad hoc on GitHub's Mac runner, which is why macOS asks you to approve it once. If you build from source, it's signed on your own Mac and isn't quarantined, so there's no approval step.
- **Two permission prompts at most:**
  - **System Audio Recording**, for beat sync. Turn it off with **Beat sync with music** in the menu.
  - **Open at login**, only if you ask for it.
- **Your cursor, app and audio data never leave your Mac.** No account, no analytics. Its only automatic network use is a weather check, at launch and every 20 minutes, that asks Open-Meteo for Dubai's weather using Dubai's coordinates (Open-Meteo can see your IP address); switch it off with **Live Dubai weather** in the menu. The only other request is a version check to GitHub, sent only when you click **Check for updates…**. The only listener is `127.0.0.1:47823`, and it refuses requests from web pages.

## What the hook installer changes

| File | Change | Backup |
|---|---|---|
| `~/.khor/bin/khor-event` | New file | n/a |
| `~/.claude/settings.json` | Adds two hooks, unless already there | `settings.json.bak-khor` |
| `~/.zshrc` | Appends a block marked `# >>> khor >>>` | `.zshrc.bak-khor` |

## Uninstall

**If you downloaded Khor.zip:**
1. Choose **Quit Khor** from the Khor menu (خور in the menu bar).
2. Drag **Khor** from Applications to the Bin.
3. Optional: delete `~/Library/Application Support/Khor` (your sounds and snapshots).
4. If Khor is still under System Settings → General → Login Items, remove it there.

**If you built from source or connected dev tools,** run this from the `khor` folder:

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
