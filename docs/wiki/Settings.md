# Settings

Choose **Edit settings** in the menu, or edit `~/.khor/config.json`. Khor reloads when you save.
Every key is optional.

| Key | Default | What it does |
|---|---|---|
| `screens` | `"main"` | `"all"` puts the wallpaper on every display |
| `fps` | `30` | Frame rate. Low Power Mode drops it to 20 |
| `maxPixelRatio` | `1.5` | Lower it to save battery on Retina screens |
| `sleepAfter` | `120` | Seconds without input before the tank sleeps |
| `volume` | `0.8` | Sound volume, 0 to 1 |
| `errorStreakStart` | `4` | The error count where escalation starts |
| `fountainShows` | `true` | Evening fountain shows outside the music mood |
| `micMeansCall` | `true` | Treat any microphone use as a call |
| `moods` | `{}` | Map app bundle IDs to moods: `default`, `coding`, `chat`, `music`, `call`, `finder` |
| `lat`, `lon` | Dubai | Where the sun and moon are computed |
| `timeZone` | `"Asia/Dubai"` | The clock used for holidays and shows |
| `eventPort` | `47017` | The local hook port. Also set `KHOR_PORT` for `khor-event` |

Example:

```json
{
  "screens": "all",
  "moods": { "com.figma.Desktop": "coding" }
}
```

Find an app's bundle ID with `osascript -e 'id of app "Figma"'`.
