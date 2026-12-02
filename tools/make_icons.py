"""Render the PNG app icons (app/icons/icon-192.png, icon-512.png) with Pillow.

The design matches app/icons/icon.svg: paper background, cinnabar enso, 墨 in KaiTi.
Usage: python tools/make_icons.py
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'app' / 'icons'
FONTS = ['C:/Windows/Fonts/simkai.ttf', 'C:/Windows/Fonts/simsun.ttc', '/System/Library/Fonts/STKaiti.ttc',
         '/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc']
PAPER, INK, CINNABAR = (246, 243, 236), (28, 27, 24), (216, 67, 44)


def font(size):
    for f in FONTS:
        if Path(f).exists():
            return ImageFont.truetype(f, size)
    raise SystemExit('No CJK font found: edit FONTS in tools/make_icons.py')


def render(size):
    s = 4  # supersampling
    W = size * s
    img = Image.new('RGB', (W, W), PAPER)
    d = ImageDraw.Draw(img)
    # maskable icons: keep the drawing inside the central 80 % safe zone
    r = W * 0.34
    c = W / 2
    d.arc([c - r, c - r, c + r, c + r], start=-75, end=225, fill=CINNABAR, width=int(W * 0.045))
    f = font(int(W * 0.40))
    d.text((c, c + W * 0.01), '墨', font=f, fill=INK, anchor='mm')
    return img.resize((size, size), Image.LANCZOS)


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    for n in (192, 512):
        render(n).save(OUT / f'icon-{n}.png', optimize=True)
        print('wrote', OUT / f'icon-{n}.png')
