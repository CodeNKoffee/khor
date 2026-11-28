#!/usr/bin/env python3
"""Draws Khor's icons, both original designs:

- the app icon: Khor's own night render of the skyline and the creek, under the خور wordmark
- the menu-bar icon: the same wordmark as a template image (macOS tints it for light and dark menu bars)

The wordmark is hand-built from geometric strokes (no font), so there's no font licence to worry about.
Needs Pillow. Run from the repo root: python3 scripts/make-icon.py [path/to/scene.jpg]
"""
import os, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# خور as a rounded geometric wordmark, built from strokes on a 16 x 11 grid (right to left):
# kha (stem, head and dot) joined to waw (round head, tail sweeping down-left), then a free-standing ra.
STROKE = 1.35
def _bez(p0, c, p1, n=24):
    return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t * t * p1[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t * t * p1[1]) for t in (i / n for i in range(n + 1))]
PATHS = {
    'kha': [[(7.2, 7.0), (13.4, 7.0), (13.4, 3.4)], [(13.4, 3.4)] + _bez((13.4, 3.4), (9.6, 2.6), (9.2, 4.6))[1:]],
    'waw': [_bez((6.4, 7.0), (4.2, 7.6), (2.2, 10.4))],
    'ra':  [_bez((1.2, 6.2), (1.0, 8.8), (-1.4, 10.0))],
}
RINGS = {'waw': (6.1, 5.25, 1.25)}   # centre x, centre y, radius of the waw's head
DOTS = {'kha': (11.3, 0.9, 0.85)}
GRID_W, GRID_H, X0 = 16, 11, 1.8   # x runs from -1.8 to 14.2

def wordmark(draw, ox, oy, unit, colors, dot_color=None):
    P = lambda x, y: (ox + (x + X0) * unit, oy + y * unit)
    w = max(1, round(STROKE * unit))
    for name, paths in PATHS.items():
        for path in paths:
            pts = [P(*q) for q in path]
            draw.line(pts, fill=colors[name], width=w, joint='curve')
            for q in (pts[0], pts[-1]):
                draw.ellipse([q[0] - w / 2, q[1] - w / 2, q[0] + w / 2, q[1] + w / 2], fill=colors[name])
    for name, (cx, cy, r) in RINGS.items():
        x, y = P(cx, cy)
        R = (r + STROKE / 2) * unit
        draw.ellipse([x - R, y - R, x + R, y + R], outline=colors[name], width=w)
    for name, (cx, cy, r) in DOTS.items():
        x, y = P(cx, cy)
        draw.ellipse([x - r * unit, y - r * unit, x + r * unit, y + r * unit], fill=dot_color or colors[name])

def app_icon(scene_path):
    S = 1024
    art = Image.open(scene_path).convert('RGB')
    w, h = art.size
    side = int(h * 0.74)  # a square around the Burj Khalifa: towers above, reflections below
    cx, top = int(w * 0.572), int(h * 0.06)
    art = art.crop((cx - side // 2, top, cx + side // 2, top + side)).resize((824, 824), Image.LANCZOS)
    art = ImageEnhance.Contrast(art).enhance(1.1)
    # deepen the water at the bottom so the wordmark reads
    shade = Image.new('L', (824, 824))
    ImageDraw.Draw(shade).rectangle([0, 0, 824, 824], fill=0)
    for y in range(824):
        v = max(0, (y - 380) / 444)
        ImageDraw.Draw(shade).line([(0, y), (824, y)], fill=int(200 * v ** 1.2))
    art = Image.composite(Image.new('RGB', (824, 824), (8, 20, 32)), art, shade)

    unit = 36
    mw, mh = GRID_W * unit, GRID_H * unit
    ox, oy = (824 - mw) // 2, 824 - mh - 70
    K = 4  # draw the wordmark four times larger, then scale down, for smooth edges
    big = Image.new('L', (824 * K, 824 * K), 0)
    wordmark(ImageDraw.Draw(big), ox * K, oy * K, unit * K, {k: 255 for k in PATHS}, dot_color=0)
    mark = big.resize((824, 824), Image.LANCZOS)
    dotbig = Image.new('L', (824 * K, 824 * K), 0)
    dd = ImageDraw.Draw(dotbig)
    for cx, cy, r in DOTS.values():
        x, y = (ox + (cx + X0) * unit) * K, (oy + cy * unit) * K
        dd.ellipse([x - r * unit * K, y - r * unit * K, x + r * unit * K, y + r * unit * K], fill=255)
    dot = dotbig.resize((824, 824), Image.LANCZOS)
    glow = Image.composite(Image.new('L', (824, 824), 255), Image.new('L', (824, 824), 0), Image.eval(mark, lambda v: v)).filter(ImageFilter.GaussianBlur(18))
    art = Image.composite(Image.new('RGB', (824, 824), (0, 110, 140)), art, glow.point(lambda v: v * 0.6))
    art = Image.composite(Image.new('RGB', (824, 824), (255, 255, 255)), art, mark)
    art = Image.composite(Image.new('RGB', (824, 824), (0, 190, 222)), art, dot)

    icon = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    mask = Image.new('L', (824, 824), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, 823, 823], radius=185, fill=255)
    shadow = Image.new('L', (S, S), 0)
    ImageDraw.Draw(shadow).rounded_rectangle([100, 112, 924, 936], radius=185, fill=110)
    shadow = shadow.filter(ImageFilter.GaussianBlur(16))
    icon.paste((0, 0, 0, 255), (0, 0), shadow)
    icon.paste(art, (100, 100), mask)
    return icon

def menu_icon(height):
    """Template image for the menu bar: black wordmark on transparent, macOS tints it."""
    unit = height / GRID_H
    img = Image.new('RGBA', (int(GRID_W * unit + 0.999), height), (0, 0, 0, 0))
    big = Image.new('L', (img.width * 8, height * 8), 0)
    wordmark(ImageDraw.Draw(big), 0, 0, unit * 8, {k: 255 for k in PATHS})
    a = big.resize(img.size, Image.LANCZOS)
    img.putalpha(a)
    return img

def main():
    scene = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'docs', 'readme', 'scene-icon.jpg')
    icon = app_icon(scene)
    with tempfile.TemporaryDirectory() as tmp:
        iconset = os.path.join(tmp, 'AppIcon.iconset'); os.mkdir(iconset)
        for size in (16, 32, 128, 256, 512):
            icon.resize((size, size), Image.LANCZOS).save(os.path.join(iconset, f'icon_{size}x{size}.png'))
            icon.resize((size * 2, size * 2), Image.LANCZOS).save(os.path.join(iconset, f'icon_{size}x{size}@2x.png'))
        subprocess.run(['iconutil', '-c', 'icns', iconset, '-o', os.path.join(ROOT, 'mac', 'AppIcon.icns')], check=True)
    icon.resize((512, 512), Image.LANCZOS).save(os.path.join(ROOT, 'web', 'app-icon.png'))
    menu_icon(16).save(os.path.join(ROOT, 'mac', 'MenuIcon.png'))
    menu_icon(32).save(os.path.join(ROOT, 'mac', 'MenuIcon@2x.png'))
    print('Wrote mac/AppIcon.icns, mac/MenuIcon.png, mac/MenuIcon@2x.png and web/app-icon.png')

if __name__ == '__main__':
    main()
