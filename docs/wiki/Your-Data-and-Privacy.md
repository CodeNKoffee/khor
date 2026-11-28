# Your Data and Privacy

Khor has no account, no analytics and makes no network calls.

| What | Where it lives | Leaves your Mac? |
|---|---|---|
| Settings | `~/.khor/config.json` | No |
| Your sound clips | `~/.khor/sounds/` | No |
| Menu choices (mute, beat sync) | macOS user defaults for Khor | No |
| Hook events | Sent to `127.0.0.1:47017` only | No |

## What it reads

- **Cursor position and clicks.** It reads where the pointer is and whether a click hit the bare desktop. It never reads keystrokes.
- **The app in front.** Only its bundle ID, to pick a mood.
- **Whether the microphone is in use.** Not the audio itself.
- **System audio, only in the music mood.** macOS asks for **Screen & System Audio Recording**. Khor turns sound into a few loudness numbers for the fountain and keeps nothing. Turn it off with **Beat sync with music**.

## Removing everything

1. Quit Khor and delete `Khor.app`.
2. Delete `~/.khor`.
3. Undo the hooks as described in [[Dev Hooks]].
