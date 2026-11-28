# Sounds

Khor comes with its own sound set, synthesised from scratch by [`scripts/make-sounds.py`](https://github.com/CodeNKoffee/khor/blob/main/scripts/make-sounds.py): no samples or recordings, so nothing is copyrighted. The palette is Gulf and Arabian, and every situation sounds different.

| File name | Plays when | Built-in sound |
|---|---|---|
| `done` | Claude Code finishes | A rising oud phrase in maqam Hijaz, a daf hit and a qanun shimmer |
| `waiting` | Claude Code needs you | A ney asks a rising question over soft frame-drum taps |
| `error-1`, `error-2`, `error-3` | The first, second and third error in a row | One darbuka doum, then two with a falling half-step, then a falling Hijaz phrase |
| `error-long` | The long one, from the Nth error in a row | A dhow horn swells, the darbuka rolls faster, the oud falls an octave, one huge doum |
| `streak-broken` | A successful command ends a long streak | A joyful trill, daf and a racing qanun run |
| `git-commit` | You commit (with the git hook) | Arabic coffee poured from the dallah, and the finjan clinks |
| `feed` | You feed the fish | Food plopping into the water |
| `iftar-cannon` | The iftar cannon at Ramadan sunset | A cannon boom rolling across the water |
| `whale-shark`, `falcon`, `flamingos`, `fireworks` | You summon them | A deep dhow horn, a falcon's cry, flamingo honks, a firework |

## Your own clips

Menu → **Open sounds folder** opens `~/Library/Application Support/Khor/sounds`. A clip there with one of the names above replaces the built-in sound. Any other event name plays a clip with the same name, for example `khor-event airhorn` plays `airhorn.mp3`.

Use any of these extensions: `mp3`, `m4a`, `wav`, `aiff`, `caf`, `aac`, for example `error-long.m4a`.

- Sounds are muted during calls (when the microphone is in use) and when you choose **Mute sounds**.
- Only use clips you have the right to use, that respect others, and keep them out of the repository.
- To change the built-in set, edit `scripts/make-sounds.py` and run `python3 scripts/make-sounds.py` (needs numpy).
