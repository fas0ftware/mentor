"""Draw Mentor's icons: a check mark inside a ring, with a small pointer at the top (a guide).

    python3 tools/make_icons.py      (needs Pillow)

Writes assets/icon.png, the Android adaptive foreground and monochrome layers, the splash image
and the white notification icon.
"""
from pathlib import Path

from PIL import Image, ImageDraw

BG = (15, 20, 25, 255)
ACCENT = (106, 171, 241, 255)
WHITE = (245, 240, 225, 255)
OUT = Path(__file__).resolve().parent.parent / "assets"
S = 4  # supersampling


def mark(size: int, scale: float, ring, check, bg=None) -> Image.Image:
    big = size * S
    im = Image.new("RGBA", (big, big), bg or (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    c = big / 2
    r = big * 0.30 * scale
    w = int(big * 0.055 * scale)
    d.ellipse([c - r, c - r, c + r, c + r], outline=ring, width=w)
    # pointer on top of the ring
    p = big * 0.085 * scale
    d.polygon([(c, c - r - p * 1.25), (c - p * 0.8, c - r + p * 0.2), (c + p * 0.8, c - r + p * 0.2)], fill=ring)
    # check mark
    pts = [(c - r * 0.48, c + r * 0.02), (c - r * 0.12, c + r * 0.38), (c + r * 0.52, c - r * 0.34)]
    d.line(pts, fill=check, width=int(w * 1.15), joint="curve")
    for x, y in (pts[0], pts[-1]):
        e = w * 0.575
        d.ellipse([x - e, y - e, x + e, y + e], fill=check)
    return im.resize((size, size), Image.LANCZOS)


def main() -> None:
    OUT.mkdir(exist_ok=True)
    mark(1024, 1.0, ACCENT, WHITE, BG).save(OUT / "icon.png")
    mark(1024, 0.72, ACCENT, WHITE).save(OUT / "android-icon-foreground.png")       # adaptive safe zone
    mark(1024, 0.72, WHITE, WHITE).save(OUT / "android-icon-monochrome.png")
    mark(512, 1.0, ACCENT, WHITE).save(OUT / "splash-icon.png")
    mark(96, 1.15, (255, 255, 255, 255), (255, 255, 255, 255)).save(OUT / "notification-icon.png")
    mark(48, 1.0, ACCENT, WHITE, BG).save(OUT / "favicon.png")


if __name__ == "__main__":
    main()
