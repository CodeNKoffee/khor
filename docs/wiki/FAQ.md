# FAQ

**The wallpaper doesn't show.**
Make sure Khor is running (fish in the menu bar). Then choose **Reload scene**, and **Resume scene** if it's paused.

**The fish don't dance to music.**
Allow System Audio Recording in System Settings → Privacy & Security. After a rebuild macOS may ask again, because ad-hoc builds change signature.

**Clicking doesn't drop food.**
Only clicks on the bare desktop count, not inside app windows.

**Does it slow my Mac?**
It stops rendering when the desktop is covered or paused. On battery it drops to 30 fps and a lower resolution.

**Claude Code events don't arrive.**
Run `curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:47823/event/done`. It should print `204`. Hooks only load in Claude Code sessions started after you add them.

**How do I see what it looks like on my screen?**
Run `curl -s http://127.0.0.1:47823/event/snapshot`, then open `~/Library/Application Support/Khor/snapshot-0.jpg`.

**Will it work on macOS 26 Tahoe and later?**
It uses long-standing public APIs: a desktop-level window, WebKit and a Core Audio process tap. It's built and tested on macOS 26.
