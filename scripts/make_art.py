"""Draws the app icon and launch screen: a glowing diamond-wedge tank over a neon grid.
Run from the repo root with `python3 scripts/make_art.py` (needs Pillow)."""
from PIL import Image, ImageDraw, ImageFilter, ImageChops

INK = (5, 7, 15)
CY, PINK, GOLD = (70, 242, 255), (255, 79, 216), (255, 212, 71)
RAIN = [(57, 255, 136), (255, 225, 74), (58, 184, 255), (255, 79, 216)]

def glow_layer(size, draw_fn, blur, gain=1.6):
    layer = Image.new('RGB', size, (0, 0, 0))
    draw_fn(ImageDraw.Draw(layer))
    out = layer.copy()
    for r, k in ((blur, 1.0), (blur * 3, 0.8)):
        out = ImageChops.add(out, Image.eval(layer.filter(ImageFilter.GaussianBlur(r)), lambda v: min(255, int(v * k * gain))))
    return out

def scene(S, wedge_scale, horizon):
    img = Image.new('RGB', (S, S), INK)
    # sky glow above the horizon
    sky = Image.new('RGB', (S, S), (0, 0, 0)); d = ImageDraw.Draw(sky)
    for y in range(int(S * horizon)):
        t = y / (S * horizon); c = (int(60 * t ** 3), int(30 * t ** 3), int(110 * t ** 3)); d.line([(0, y), (S, y)], fill=c)
    img = ImageChops.add(img, sky)
    hy, cx = S * horizon, S / 2
    def grid(d):
        w = max(2, S // 180)
        for i in range(-14, 15):  # lines running toward the horizon
            d.line([(cx + i * S * 0.16, S * 1.05), (cx + i * S * 0.012, hy)], fill=(18, 80, 125), width=w)
        z = 1.0
        while z < 40:  # cross lines, closer together toward the horizon
            y = hy + (S - hy) * 1.2 / z
            if y < S * 1.1: d.line([(0, y), (S, y)], fill=(18, 80, 125), width=w)
            z *= 1.45
        d.line([(0, hy), (S, hy)], fill=PINK, width=w * 2)
    img = ImageChops.add(img, glow_layer((S, S), grid, S / 300, 0.9))
    # the tank, seen from behind and above: a kite with a raised spine
    s, ty = S * wedge_scale, S * (horizon + (1 - horizon) * 0.42)
    nose, left, right, tail, top = (cx, ty - 0.55 * s), (cx - 0.62 * s, ty + 0.18 * s), (cx + 0.62 * s, ty + 0.18 * s), (cx, ty + 0.34 * s), (cx, ty - 0.02 * s)
    body = Image.new('RGB', (S, S), (0, 0, 0)); bd = ImageDraw.Draw(body)
    bd.polygon([nose, left, tail, right], fill=(10, 30, 48))
    bd.polygon([nose, left, top], fill=(14, 52, 74)); bd.polygon([nose, top, right], fill=(9, 38, 58))
    mask = Image.new('L', (S, S), 0); ImageDraw.Draw(mask).polygon([nose, left, tail, right], fill=255)
    img.paste(body, (0, 0), mask)
    def edges(d):
        w = max(3, int(s / 34))
        for a, b in ((nose, left), (left, tail), (tail, right), (right, nose), (nose, top), (left, top), (right, top), (top, tail)):
            d.line([a, b], fill=CY, width=w)
        r = s * 0.035; d.polygon([(cx, top[1] - r), (cx + r, top[1] + r * 0.6), (cx, top[1] + r * 2.2), (cx - r, top[1] + r * 0.6)], fill=PINK)
        r = s * 0.06; d.ellipse([cx - r, tail[1] - r * 0.5, cx + r, tail[1] + r * 0.5], fill=(120, 220, 255))
    img = ImageChops.add(img, glow_layer((S, S), edges, s / 60, 1.1))
    # a short rainbow light trail under the tail
    def trail(d):
        w = max(3, int(s / 30))
        for i, c in enumerate(RAIN):
            x = cx + (i - 1.5) * w * 1.3
            d.line([(x, tail[1] + s * 0.05), (x, S * 1.02)], fill=tuple(int(v * 0.55) for v in c), width=w)
    img = ImageChops.add(img, glow_layer((S, S), trail, s / 50))
    return img

scene(1024, 0.62, 0.36).save('ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png')
sp = scene(2732, 0.16, 0.5)
for n in ('splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png'):
    sp.save('ios/App/App/Assets.xcassets/Splash.imageset/' + n)
print('art written')
