# Sounds

Every event has a built-in placeholder tone. Replace any of them with your own clip.

1. Choose **Open sounds folder** in the menu (`~/.khor/sounds`).
2. Drop in a clip named after the event, for example `claude-done.mp3`.
3. That's it. Khor notices new files on its own.

Formats: `.mp3`, `.m4a`, `.wav`, `.aiff`.

| File name | Plays when |
|---|---|
| `claude-done` | Claude Code finishes |
| `claude-waiting` | Claude Code needs you |
| `error` | Errors 1 to 3 in a row |
| `streak-4` … `streak-7` | 4th, 5th, 6th, and 7th-and-later errors in a row |
| `streak-broken` | The first success after a streak of 4 or more |
| `git-commit` | A commit is made |
| `food-plop` | Food drops in the tank |
| `firework` | A firework pops |
| `iftar-cannon` | Sunset during Ramadan |
| `wake` | The tank wakes from sleep |

Sounds never play in the call mood or when **Mute sounds** is on.
Only use clips you have the right to use. They stay on your Mac and are never part of the repository.
