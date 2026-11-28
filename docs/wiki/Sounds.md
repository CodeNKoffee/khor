# Sounds

Menu → **Open sounds folder** opens `~/Library/Application Support/Khor/sounds`.

| File name | Plays when |
|---|---|
| `done` | Claude Code finishes |
| `waiting` | Claude Code needs you |
| `error-1`, `error-2`, `error-3` | The first, second and third error in a row |
| `error-long` | The long one, from the Nth error in a row |
| `streak-broken` | A successful command ends a long streak |
| `git-commit` | You commit (with the git hook) |
| `iftar-cannon` | The iftar cannon at Ramadan sunset |

Any other event name plays a clip with the same name, for example `khor-event airhorn` plays `airhorn.mp3`.

Use any of these extensions: `mp3`, `m4a`, `wav`, `aiff`, `caf`, `aac`, for example `error-long.m4a`. Missing files fall back to built-in Mac sounds.

- Sounds are muted during calls (when the microphone is in use) and when you choose **Mute sounds**.
- Only use clips you have the right to use, and keep them out of the repository.
