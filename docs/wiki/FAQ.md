# FAQ

**Why does macOS say the app can't be opened?**
It's signed on your Mac, not by Apple. Right-click the app and choose **Open** once. See [[Getting Started]].

**Does it drain my battery?**
It runs at 30 fps, pauses when hidden behind full-screen apps and drops to 20 fps in Low Power Mode. Lower `fps` or `maxPixelRatio` in [[Settings]] for more savings.

**Why is the fountain not following my music?**
Beat sync needs **Screen & System Audio Recording** permission and only runs in the music mood. Check **Beat sync with music** in the menu. See [[Your Data and Privacy]].

**Clicking the desktop doesn't feed the fish.**
Clicks only count on the bare desktop, not on windows, icons, the Dock or the menu bar.

**My hooks do nothing.**
Make sure Khor is running, then try `~/.khor/bin/khor-event claude-done`. If you changed `eventPort`, set `KHOR_PORT` too. See [[Dev Hooks]].

**Can I see it on all my displays?**
Yes: set `"screens": "all"` in [[Settings]]. Each display runs its own scene, so it uses more power.

**The holiday came a day early or late.**
Islamic dates follow the Umm al-Qura calendar, and the announced date can shift after moon sighting. See [[Calendar and Sky]].
