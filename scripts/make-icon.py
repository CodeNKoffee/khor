#!/usr/bin/env python3
"""Draws Khor's app icon (an original design: dusk over the creek, a skyline and a fish) and writes mac/AppIcon.icns.
Needs Pillow. Run from the repo root: python3 scripts/make-icon.py"""
import os, subprocess, tempfile
from PIL import Image, ImageDraw, ImageFilter

S = 1024

def lerp(a, b, t): return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))

def icon():
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    art = Image.new('RGB', (S, S))
    d = ImageDraw.Draw(art)
    horizon = 600
    for y in range(S):  # dusk sky over teal water
        if y < horizon:
            t = y / horizon
            c = lerp((22, 34, 66), (232, 138, 112), t ** 1.6)
        else:
            t = (y - horizon) / (S - horizon)
            c = lerp((0, 150, 175), (6, 52, 70), t ** 0.8)
        d.line([(0, y), (S, y)], fill=c)
    # sun glow
    glow = Image.new('L', (S, S), 0)
    ImageDraw.Draw(glow).ellipse([380, 430, 660, 710], fill=200)
    glow = glow.filter(ImageFilter.GaussianBlur(70))
    art = Image.composite(Image.new('RGB', (S, S), (255, 214, 150)), art, glow)
    d = ImageDraw.Draw(art)
    # skyline silhouette, with a tall needle tower
    sil = (24, 28, 40)
    blocks = [(150, 520), (200, 470), (250, 540), (300, 430), (350, 500), (590, 480), (640, 410), (690, 520), (740, 455), (800, 530), (850, 490)]
    for x, top in blocks:
        d.rectangle([x, top, x + 44, horizon], fill=sil)
    d.polygon([(480, horizon), (500, 330), (512, 150), (524, 330), (544, horizon)], fill=sil)
    d.rectangle([470, 470, 554, horizon], fill=sil)
    # water reflection streaks
    for i, y in enumerate(range(horizon + 14, horizon + 120, 18)):
        w = 200 - i * 26
        d.line([(512 - w, y), (512 + w, y)], fill=(255, 214, 160), width=5)
    # fish
    fish = (255, 255, 255)
    cx, cy = 512, 800
    d.ellipse([cx - 150, cy - 70, cx + 110, cy + 70], fill=fish)
    d.polygon([(cx + 90, cy), (cx + 210, cy - 80), (cx + 190, cy), (cx + 210, cy + 80)], fill=fish)
    d.ellipse([cx - 100, cy - 22, cx - 64, cy + 14], fill=(6, 52, 70))
    # rounded-square mask, macOS style
    mask = Image.new('L', (S, S), 0)
    ImageDraw.Draw(mask).rounded_rectangle([100, 100, 924, 924], radius=185, fill=255)
    art = art.resize((824, 824), Image.LANCZOS)
    img.paste(art, (100, 100), mask.crop((100, 100, 924, 924)))
    return img

def main():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    base = icon()
    with tempfile.TemporaryDirectory() as tmp:
        iconset = os.path.join(tmp, 'AppIcon.iconset')
        os.mkdir(iconset)
        for size in (16, 32, 128, 256, 512):
            base.resize((size, size), Image.LANCZOS).save(os.path.join(iconset, f'icon_{size}x{size}.png'))
            base.resize((size * 2, size * 2), Image.LANCZOS).save(os.path.join(iconset, f'icon_{size}x{size}@2x.png'))
        subprocess.run(['iconutil', '-c', 'icns', iconset, '-o', os.path.join(root, 'mac', 'AppIcon.icns')], check=True)
    base.save(os.path.join(root, 'web', 'app-icon.png'))
    print('Wrote mac/AppIcon.icns and web/app-icon.png')

if __name__ == '__main__':
    main()
