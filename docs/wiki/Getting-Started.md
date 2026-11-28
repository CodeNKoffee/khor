# Getting Started

## What you need

A Mac with Apple silicon on macOS 14.4 or later.

## Download (recommended)

1. [Download Khor.zip](https://github.com/CodeNKoffee/khor/releases/latest/download/Khor.zip) and open it.
2. Drag **Khor** into **Applications** and open it.
3. First time only: **System Settings → Privacy & Security → Open Anyway**. macOS shows this for free apps outside Apple's paid program.
4. A 45-second intro plays: a tour of the scene from dawn to night that ends on where everything is, with a choice to start Khor with your Mac. **Skip intro** (or Esc) jumps to the end. Then look for خور (the Khor icon) in the menu bar. **Play intro** in that menu shows it again.

## Start it again after quitting

Khor lives in the menu bar and has no Dock icon. After **Quit Khor**, open it again from **Launchpad**, **Spotlight** (⌘ Space, type "Khor") or the **Applications** folder. Opening it while it's running shows its menu.

## Build from source (developers)

You need Apple's command line tools (`xcode-select --install`, which includes git).

```bash
git clone https://github.com/CodeNKoffee/khor.git
cd khor
./build.sh install
```

This builds `Khor.app`, copies it to Applications and opens it. Look for خور in the menu bar.

## First launch

- macOS asks for **System Audio Recording**. Allow it if you want the fish to dance to your music. Khor measures loudness only and records nothing.
- Ad-hoc builds change signature on every rebuild, so macOS may ask again after you rebuild.
- To start it with your Mac, choose **Open at login** in the menu.

## Check it's working

Move the cursor over the bare desktop: ripples spread and the fish follow. Click the desktop to throw food: it arcs out, lands with a plop, and the fish race to it.
Menu → **Test events** → **Claude Code finished** should make a fish leap.
