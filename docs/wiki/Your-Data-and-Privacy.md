# Your Data and Privacy

Khor runs on your Mac. No account, no analytics. Its only automatic network use is a weather check, at launch and every 20 minutes, that fetches Dubai's real weather from Open-Meteo using Dubai's fixed coordinates (never yours); switch it off with **Live Dubai weather** in the menu. Like any web service, Open-Meteo can see your IP address. The only other request is a version check, sent only when you click **Check for updates…** in the menu. It asks GitHub for the newest release number, can't download or install anything, and GitHub can see your IP address too.

| It reads | Why |
|---|---|
| Cursor position | So the fish can follow and the camera can shift |
| Where you click, and which on-screen windows are there (positions only) | To feed the fish only on desktop clicks |
| The name and bundle ID of the app in front | For moods |
| Whether the microphone is in use (not what it hears) | For the quiet call mood |
| Seconds since your last input | For sleep |
| Whether you're on battery | To save power |
| System audio loudness and bass, about 30 times a second | So the fish can dance. Nothing is recorded. Pausing stops it |

It never reads keystrokes, window contents or window titles. The zsh hook sends only `error` or `success`, never the command.

## What it stores

`~/Library/Application Support/Khor/`: your `sounds` and any `snapshot-N.jpg` you asked for. Settings such as mute and the long-meme count are in the app's preferences.

## The local port

`127.0.0.1:47823` accepts only `/event/<name>` requests from your own Mac and refuses any request that comes from a web page.

## The browser demo

Static files with a strict content security policy. No cookies, trackers or third-party requests.
