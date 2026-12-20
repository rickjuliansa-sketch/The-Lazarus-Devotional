"""Draw the app icon (gold three-bar Orthodox cross on the candlelit ground) as PNGs.
Usage: python3 scripts/make-icons.py   (writes public/icon-192.png, public/icon-512.png,
public/apple-touch-icon.png, public/icon-maskable-512.png)"""
import os
from PIL import Image, ImageDraw, ImageFilter

GROUND, GOLD, GLOW = (21, 16, 12), (233, 203, 126), (120, 80, 30)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public")

def icon(size, pad):
    s = 4 * size  # draw large, then shrink for smooth edges
    im = Image.new("RGB", (s, s), GROUND)
    glow = Image.new("L", (s, s), 0)
    ImageDraw.Draw(glow).ellipse([s * 0.18, s * 0.14, s * 0.82, s * 0.86], fill=150)
    glow = glow.filter(ImageFilter.GaussianBlur(s * 0.12))
    im.paste(Image.new("RGB", (s, s), GLOW), (0, 0), glow)
    d = ImageDraw.Draw(im)
    inner = s * (1 - 2 * pad)
    cx, top = s / 2, s * pad + inner * 0.08
    h, w = inner * 0.84, inner * 0.07
    d.rectangle([cx - w / 2, top, cx + w / 2, top + h], fill=GOLD)               # upright
    def bar(y, half):
        d.rectangle([cx - half, y - w / 2, cx + half, y + w / 2], fill=GOLD)
    bar(top + h * 0.12, inner * 0.14)                                           # title board
    bar(top + h * 0.32, inner * 0.32)                                           # main beam
    y, half = top + h * 0.74, inner * 0.2                                       # slanted footrest
    # Christ's right (the viewer's left) points up, towards the good thief.
    d.polygon([(cx - half, y - inner * 0.06 - w / 2), (cx + half, y + inner * 0.06 - w / 2),
               (cx + half, y + inner * 0.06 + w / 2), (cx - half, y - inner * 0.06 + w / 2)], fill=GOLD)
    return im.resize((size, size), Image.LANCZOS)

icon(192, 0.12).save(os.path.join(OUT, "icon-192.png"))
icon(512, 0.12).save(os.path.join(OUT, "icon-512.png"))
icon(512, 0.22).save(os.path.join(OUT, "icon-maskable-512.png"))
icon(180, 0.12).save(os.path.join(OUT, "apple-touch-icon.png"))
print("icons written")
