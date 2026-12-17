"""서라벌 탐방 — 크리스마스 그림 만들기 (겨울 그림 위에 장식을 더한 다섯 번째 '계절').

Writes components/explore/assets/<name>-christmas.png for every season image (warm snow, decorated firs, lamp-lit
windows, wreaths), interior-tiles-christmas.png (red door frames and wainscot) and xmas-tree.png (the big tree
in front of the main entrance). All original pixel art drawn here. Called from tools/build_explore_data.py.
"""
from pathlib import Path

import numpy as np
from PIL import Image

import season_art as S

T = 32
WARM_SNOW = np.array([1.0, 0.98, 0.965])
FIR = [S.hexrgb(c) for c in ('#123524', '#1b4a30', '#27633d', '#3a7d4c')]
SNOW = [S.hexrgb('#fffaf2'), S.hexrgb('#ecdcd6')]
RED, RED_L, RED_D = S.hexrgb('#c8202f'), S.hexrgb('#ff7a6e'), S.hexrgb('#7d1420')
GOLD, GOLD_L, GOLD_D = S.hexrgb('#f3b93c'), S.hexrgb('#fff0b0'), S.hexrgb('#b5761c')
CREAM = S.hexrgb('#fff3dc')
GLASS = {'#d6e4e8': '#fff0b8', '#b0c4cc': '#ffd27a', '#b3bfc2': '#ffd27a', '#93a4ab': '#f0b45e',
         '#8096a2': '#eaa64e', '#6b7d88': '#d08a3c'}


def px(a, x, y, c):
    if 0 <= y < a.shape[0] and 0 <= x < a.shape[1]:
        a[y, x, :3] = c
        a[y, x, 3] = 1


def ball(a, x, y, c, hi, lo):
    """4x4 shiny bauble"""
    for dy, row in enumerate(('.##.', '####', '####', '.##.')):
        for dx, k in enumerate(row):
            if k == '#':
                px(a, x + dx, y + dy, lo if dx + dy > 4 else c)
    px(a, x + 1, y + 1, hi)


def star(a, cx, cy, r=5):
    for y in range(-r, r + 1):
        for x in range(-r, r + 1):
            ang = np.arctan2(x, -y)
            rad = np.hypot(x, y)
            k = (ang / (2 * np.pi) * 5) % 1
            lim = r * (0.42 + 0.62 * abs(k - 0.5) * 2)
            if rad <= lim:
                px(a, cx + x, cy + y, GOLD_L if x < 0 and y < 1 else GOLD)


def gift(a, x, y, w, h, body, band):
    a[y:y + h, x:x + w, :3] = body
    a[y:y + h, x:x + w, 3] = 1
    a[y:y + h, x + w - 2:x + w, :3] = body * 0.75
    a[y + h - 1, x:x + w, :3] = body * 0.6
    m = x + w // 2
    a[y:y + h, m - 1:m + 1, :3] = band
    a[y + 2:y + 4, x:x + w, :3] = band
    for dx, dy in ((-3, -2), (-2, -3), (-2, -1), (-1, -2), (0, -2), (1, -3), (1, -1), (2, -2), (-1, -1), (0, -1)):
        px(a, m + dx, y + dy, band)


def fir(w, h, tiers, seed, snow=0.35, ornaments=True, topper=True, gifts=False):
    """layered fir: every tier is a fan of drooping boughs lit from the left"""
    a = np.zeros((h, w, 4))
    rng = np.random.default_rng(seed)
    cx = w // 2
    top, base = (11 if topper else 3), h - (16 if not gifts else 20)
    tw = max(5, w // 12)
    trunk = S.hexrgb('#6b432c')
    for y in range(base - 6, h - 3):
        for x in range(cx - tw // 2, cx + tw // 2 + 1):
            px(a, x, y, trunk * (1.15 if x < cx else 0.8) * (0.94 + rng.random() * 0.12))
    bounds = []
    step = (base - top) / (tiers + 0.55)
    for k in reversed(range(tiers)):                               # bottom tier first
        y0 = top + step * k * 0.97
        y1 = top + step * (k + 1.55)
        half = (w / 2 - 3) * ((k + 1.25) / (tiers + 0.25)) ** 0.9
        bough = 3.5 + k * 0.5                                      # width of one bough tip
        for x in range(int(cx - half), int(cx + half) + 1):
            u = (x - cx) / half
            edge = y1 - (u * u) * step * 0.28 + abs(((x - cx) / bough + 0.5) % 2 - 1) * 4.2 - 4
            start = y0 + (abs(u) ** 1.15) * (y1 - y0) * 0.86
            for y in range(int(start), int(edge) + 1):
                d = (edge - y)
                tone = 2.1 - u * 1.25 - (1.3 if d < 2 else 0) + (rng.random() - 0.5) * 1.1 - (0.9 if y - start > (edge - start) * .75 else 0)
                c = FIR[int(np.clip(round(tone), 0, 3))]
                px(a, x, y, c)
                if y - start < 1.6 + snow * 3.5 * (0.6 + 0.4 * np.sin(x * 0.9 + k)) and rng.random() < 0.55 + snow:
                    px(a, x, y, SNOW[0] if u < 0.25 else SNOW[1])
        bounds.append((y0, y1, half))
    if ornaments:
        for k, (y0, y1, half) in enumerate(bounds):
            yy = y1 - step * 0.42                                  # sagging gold garland
            for x in range(int(cx - half * .72), int(cx + half * .72)):
                u = (x - cx) / (half * .72)
                y = int(yy + (1 - u * u) * 4 - 2)
                px(a, x, y, GOLD if x % 3 else GOLD_L)
            n = max(2, int(half / 9))
            for j in range(n):
                u = (j + 0.5) / n * 2 - 1 + (0.12 if k % 2 else -0.08)
                x, y = int(cx + u * half * .78) - 2, int(y1 - abs(u) * step * .2 - 6 + (j % 2) * 2)
                col = [(RED, RED_L, RED_D), (GOLD, GOLD_L, GOLD_D), (CREAM, np.ones(3), CREAM * .8)][(j + k) % 3]
                ball(a, x, y, *col)
    if topper:
        star(a, cx, 8, 7 if w > 100 else 6)
    if gifts:
        gift(a, cx - 46, h - 20, 20, 17, RED, GOLD)
        gift(a, cx + 20, h - 24, 24, 21, S.hexrgb('#8f1a2a'), CREAM)
        gift(a, cx - 24, h - 14, 15, 12, GOLD, RED)
        gift(a, cx + 6, h - 13, 13, 11, S.hexrgb('#2b6a43'), RED_L)
    else:                                                           # little snow mound at the trunk
        for x in range(cx - 13, cx + 14):
            for y in range(h - 5 + int(abs(x - cx) / 6), h - 1):
                px(a, x, y, SNOW[0] if x < cx + 3 else SNOW[1])
    return a


def wreath(a, cx, cy, r):
    rng = np.random.default_rng(5)
    for y in range(-r, r + 1):
        for x in range(-r, r + 1):
            d = np.hypot(x, y)
            if r * 0.45 < d <= r + 0.3:
                px(a, cx + x, cy + y, FIR[int(np.clip(2 - x / r + rng.random(), 0, 3))])
    for k in range(5):
        ang = k * 2 * np.pi / 5
        px(a, int(round(cx + np.sin(ang) * r * .75)), int(round(cy - np.cos(ang) * r * .75)), RED_L if k % 2 else GOLD)
    for dx, dy in ((0, 0), (-1, 0), (1, 0), (-2, -1), (2, -1), (-2, 1), (2, 1), (-1, 1), (1, 1)):
        px(a, cx + dx, cy + r + dy - 1, RED)


def swag(a, x0, x1, y, sag=4, span=27, phase=0):
    """evergreen swag with coloured bulbs along a wall"""
    cols = (RED_L, GOLD_L, CREAM, GOLD)
    for x in range(x0, x1):
        u = ((x - x0) % span) / span
        yy = int(round(y + sag * 4 * u * (1 - u)))
        px(a, x, yy, FIR[1])
        px(a, x, yy + 1, FIR[2] if x % 2 else FIR[1])
        if (x - x0) % 5 == 2:
            px(a, x, yy + 2, cols[((x - x0) // 5 + phase) % 4])
            px(a, x + 1, yy + 2, cols[((x - x0) // 5 + phase) % 4])


def warm_windows(src, out):
    q = np.round(src[..., :3] * 255).astype(int)
    for a, b in GLASS.items():
        m = np.all(q == np.array([int(a[i:i + 2], 16) for i in (1, 3, 5)]), -1) & (src[..., 3] > .05)
        out[m, :3] = S.hexrgb(b)


def warm_snow(a):
    """cool blue snow -> candle-lit cream snow"""
    h, s, v = S.to_hsv(a[..., :3])
    m = (a[..., 3] > .05) & (v > .74) & (h > .5) & (h < .72) & (s < .24)
    a[m, :3] = (v[m, None] * 1.02) * WARM_SNOW


def green_pines(src, out):
    """the pines and hedges painted into the school picture stay green under their snow"""
    h, s, v, green, pink, gray, blue = S.masks(src)
    n = S.noise(h.shape, 77)
    if src.shape[:2] == (344, 856):
        green[18:52, 225:302] = False                              # bluish roof of the stair tower is not a plant
    vv = v[green]
    out[green, :3] = S.from_hsv(np.full(vv.shape, 0.38), np.full(vv.shape, 0.6), np.clip(vv * .78, 0, 1))
    up = np.zeros_like(green)
    up[2:] = green[2:] & ~green[:-2]                                # snow on top edges
    sn = (up | (green & (v > .5) & (n > .72)))
    out[sn, :3] = SNOW[0]


def interior(a):
    a = a.copy()
    h, s, v = S.to_hsv(a[..., :3])
    lime = (h > .125) & (h < .26) & (s > .35) & (v > .45)
    lime[:, 12 * T:13 * T] = False                                 # yellow tactile paving stays yellow
    view = lime[:, 28 * T:29 * T].copy()                           # trees seen through the window wall -> snow
    lime[:, 28 * T:29 * T] = False
    a[lime, :3] = S.from_hsv(np.full(v[lime].shape, .985), np.full(v[lime].shape, .82), v[lime] * .92)
    pale = (s < .2) & (v > .55)
    a[pale, :3] = np.clip(a[pale, :3] * np.array([1.03, .965, .9]), 0, 1)
    for t in (5, 6, 8, 13, 14):                                     # corridor walls: red wainscot under the rail
        c = a[21:, t * T:(t + 1) * T]
        hh, ss, vv = S.to_hsv(c[..., :3])
        m = (ss < .3) & (vv > .5)
        if t == 8:
            continue
        c[m, :3] = S.hexrgb('#b23a3a') * (vv[m, None] * .55 + .5)
    c = a[:, 28 * T:28 * T + 20]
    hh, ss, vv = S.to_hsv(c[..., :3])
    ground = view[:, :20]
    c[ground, :3] = SNOW[0] * .97
    c[~ground & (hh > .2) & (hh < .45), :3] = FIR[2]
    for t in (5, 6, 13, 14):                                        # swag along every corridor wall
        swag(a, t * T, (t + 1) * T, 1, 3, 32, t)
    for t, x0 in ((10, 24), (11, 5)):                               # same, seen from the side
        for y in range(T):
            x = t * T + x0 + int(round(1.5 * np.sin(y / T * 2 * np.pi)))
            px(a, x, y, FIR[1])
            px(a, x + 1, y, FIR[2])
            if y % 6 == 3:
                for d in (0, 1):
                    px(a, x + 2, y + d, (RED_L, GOLD_L, CREAM, GOLD)[y // 6 % 4])
    wreath(a, 7 * T + 15, 12, 5)                                    # wreath on the classroom doors
    return a


# ---------- 세워 두는 장식 (xmas-decor.png). Positions are mirrored in js/engine.js DECOR ----------
DECOR = {'snowman': (0, 0, 40, 48), 'santa': (40, 0, 40, 48), 'gifts': (80, 0, 48, 32), 'cane': (128, 0, 24, 40),
         'lamp': (152, 0, 24, 80), 'deer': (176, 0, 48, 52), 'sleigh': (0, 80, 80, 48), 'tree': (80, 48, 44, 64),
         'bells': (128, 80, 40, 36)}


def disc(a, cx, cy, rx, ry, base, light=1.08, dark=.82):
    for y in range(int(cy - ry), int(cy + ry) + 1):
        for x in range(int(cx - rx), int(cx + rx) + 1):
            u, v = (x - cx) / rx, (y - cy) / ry
            d = u * u + v * v
            if d <= 1:
                k = u * .6 + v * .8
                px(a, x, y, np.clip(base * (dark if k > .5 else light if k < -.35 else 1), 0, 1))


def rect(a, x, y, w, h, c):
    for j in range(h):
        for i in range(w):
            px(a, x + i, y + j, c)


def line(a, x0, y0, x1, y1, c, w=1):
    n = int(max(abs(x1 - x0), abs(y1 - y0))) or 1
    for k in range(n + 1):
        rect(a, int(round(x0 + (x1 - x0) * k / n)), int(round(y0 + (y1 - y0) * k / n)), w, w, c)


def decor():
    sheet = np.zeros((128, 224, 4))
    dark, snow, coal = S.hexrgb('#4a2c20'), S.hexrgb('#fbf3ee'), S.hexrgb('#33262b')

    def cell(n):
        x, y, w, h = DECOR[n]
        return sheet[y:y + h, x:x + w]

    a = cell('snowman')
    line(a, 9, 27, 1, 20, dark); line(a, 3, 22, 1, 25, dark)
    line(a, 30, 27, 38, 20, dark); line(a, 36, 22, 38, 25, dark)
    disc(a, 20, 35, 14, 12, snow); disc(a, 20, 17, 10, 9, snow)
    rect(a, 10, 23, 20, 4, RED); rect(a, 10, 26, 20, 1, RED_D); rect(a, 25, 26, 5, 10, RED); rect(a, 25, 34, 5, 2, GOLD)
    rect(a, 16, 14, 2, 3, coal); rect(a, 23, 14, 2, 3, coal)
    rect(a, 20, 17, 6, 2, S.hexrgb('#f08a2c'))
    for x, y in ((15, 20), (17, 21), (19, 22), (21, 21)):
        px(a, x, y, coal)
    rect(a, 19, 31, 2, 2, coal); rect(a, 19, 37, 2, 2, coal)
    rect(a, 9, 8, 22, 3, coal); rect(a, 13, 0, 14, 8, coal); rect(a, 13, 6, 14, 2, RED); rect(a, 14, 1, 2, 5, coal * 1.8)

    a = cell('santa')
    skin, white = S.hexrgb('#f6c9a6'), S.hexrgb('#fffaf2')
    rect(a, 12, 41, 6, 6, coal); rect(a, 21, 41, 6, 6, coal); rect(a, 10, 45, 8, 2, coal); rect(a, 21, 45, 8, 2, coal)
    disc(a, 33, 33, 6, 10, S.hexrgb('#9a6a3c')); rect(a, 30, 22, 5, 3, GOLD)
    disc(a, 20, 31, 12, 12, RED); rect(a, 18, 20, 4, 21, white); rect(a, 8, 34, 23, 3, coal); rect(a, 17, 33, 6, 5, GOLD); rect(a, 19, 35, 2, 1, coal)
    rect(a, 9, 41, 21, 2, white)
    line(a, 9, 26, 4, 20, RED, 4); rect(a, 2, 16, 6, 4, white)
    disc(a, 20, 16, 8, 7, skin); disc(a, 20, 22, 9, 7, white); rect(a, 15, 18, 10, 2, white); rect(a, 18, 20, 4, 1, RED_D)
    rect(a, 16, 14, 2, 2, coal); rect(a, 22, 14, 2, 2, coal); rect(a, 19, 16, 3, 2, S.hexrgb('#ee9a80'))
    for k in range(9):
        rect(a, 11 + k, 10 - k, 18 - k * 2 + (k // 2), 1, RED if k % 4 else RED_L)
    rect(a, 10, 9, 20, 4, white); disc(a, 27, 4, 3, 3, white)

    a = cell('gifts')
    gift(a, 2, 13, 20, 18, RED, GOLD); gift(a, 24, 9, 22, 22, S.hexrgb('#2b6a43'), CREAM)
    gift(a, 14, 20, 14, 11, GOLD, RED); gift(a, 33, 21, 13, 10, S.hexrgb('#8f1a2a'), GOLD_L); gift(a, 5, 4, 12, 9, CREAM, RED)

    a = cell('cane')
    for y in range(40):
        for x in range(24):
            on = (3 <= x <= 7 and 10 <= y < 38) or (y < 10 and 5 <= np.hypot(x - 10.5, y - 9.5) + .2 <= 9) and y >= 1 or (14 <= x <= 18 and 10 <= y < 15)
            if on:
                px(a, x, y, RED if (x + y) % 9 < 4 else white)
                if x in (7, 18):
                    a[y, x, :3] *= .82
    for dx, dy in ((-3, -2), (-2, -3), (-2, 0), (-1, -1), (3, -2), (2, -3), (2, 0), (1, -1), (0, 0), (-2, 3), (2, 3), (-1, 2), (1, 2), (0, 1), (-3, -1), (3, -1), (-2, -1), (2, -1)):
        px(a, 5 + dx + 1, 21 + dy, FIR[2]); px(a, 5 + dx + 1, 22 + dy, FIR[1])
    disc(a, 5, 38, 5, 1.4, snow)

    a = cell('lamp')
    iron = S.hexrgb('#2c3a35')
    rect(a, 10, 20, 4, 56, iron); rect(a, 10, 20, 1, 56, iron * 1.6); rect(a, 7, 72, 10, 5, iron); disc(a, 12, 77, 9, 2, snow)
    rect(a, 6, 6, 12, 14, GOLD_L); rect(a, 8, 8, 8, 10, S.hexrgb('#fffbe6')); rect(a, 5, 5, 14, 2, iron); rect(a, 7, 19, 10, 2, iron)
    rect(a, 8, 2, 8, 3, iron); rect(a, 7, 1, 10, 2, snow); rect(a, 5, 6, 1, 14, iron); rect(a, 18, 6, 1, 14, iron)
    wreath(a, 12, 32, 6)
    for y in range(42, 72):                                        # candy ribbon round the pole
        for x in range(10, 14):
            if (x + y) % 8 < 3:
                px(a, x, y, RED)

    a = cell('deer')
    fur, pale = S.hexrgb('#9c6439'), S.hexrgb('#e8cba2')
    for x in (13, 18, 29, 34):
        rect(a, x, 36, 3, 13, fur * (.8 if x in (18, 29) else 1)); rect(a, x, 47, 3, 3, coal)
    disc(a, 24, 32, 13, 7, fur); disc(a, 11, 28, 3, 3, pale)
    line(a, 33, 28, 36, 18, fur, 5); disc(a, 38, 15, 6, 5, fur); disc(a, 43, 17, 3, 2.4, pale); disc(a, 45, 15.5, 2, 2, RED)
    rect(a, 39, 13, 2, 2, coal); rect(a, 31, 11, 4, 2, fur * .85)
    horn = S.hexrgb('#6b432c')
    for m in (0, 5):
        line(a, 35 + m, 10, 32 + m, 2, horn, 2); line(a, 33 + m, 6, 29 + m, 4, horn); line(a, 34 + m, 6, 38 + m, 2, horn)
    rect(a, 32, 23, 7, 3, RED); rect(a, 36, 26, 3, 3, GOLD); rect(a, 18, 25, 12, 11, RED); rect(a, 18, 34, 12, 2, GOLD)

    a = cell('sleigh')
    gift(a, 14, 6, 18, 18, S.hexrgb('#2b6a43'), GOLD); gift(a, 34, 10, 15, 14, GOLD, RED); gift(a, 25, 14, 14, 12, CREAM, RED)
    for x in range(6, 70):
        u = (x - 6) / 64
        t0 = 12 + int(16 * min(1, u * 2.2) ** .7) - int(max(0, u - .72) * 34)
        for y in range(t0, 38 - int(max(0, u - .8) * 22)):
            px(a, x, y, RED if y < 32 else RED_D)
        rect(a, x, t0, 1, 2, GOLD)
    for x in range(14, 60, 11):
        ball(a, x, 30, GOLD, GOLD_L, GOLD_D)
    rect(a, 4, 43, 68, 2, GOLD); line(a, 71, 43, 77, 37, GOLD, 2); line(a, 77, 37, 74, 32, GOLD, 2)
    rect(a, 18, 38, 2, 5, GOLD_D); rect(a, 52, 38, 2, 5, GOLD_D)

    cell('tree')[:] = fir(44, 64, 3, 21, .12)
    a = cell('tree')
    rect(a, 14, 53, 17, 10, RED); rect(a, 14, 53, 17, 2, GOLD); rect(a, 28, 55, 3, 8, RED_D)

    a = cell('bells')
    for x, y in ((11, 20), (28, 20)):
        disc(a, x, y - 4, 6, 7, GOLD); rect(a, x - 7, y, 15, 5, GOLD); rect(a, x - 8, y + 5, 17, 3, GOLD_D); disc(a, x, y + 9, 2, 2, GOLD_D); rect(a, x - 4, y - 6, 2, 9, GOLD_L)
    disc(a, 12, 6, 8, 5, RED); disc(a, 27, 6, 8, 5, RED); disc(a, 20, 7, 3, 3, RED_L)
    return sheet


def build(assets):
    assets = Path(assets)
    L = lambda n: S.load(assets / f'{n}.png')
    written = []

    def out(a, name):
        S.save(a, assets / name)
        written.append(name)

    terr = S.season_terrain(L('terrain'), 'winter')
    for t in (S.GRASS, S.SAND, S.STONE):
        c = terr[:, t * T:(t + 1) * T, :3]
        c[:] = np.clip(c * np.array([1.045, 1.0, .985]), 0, 1)
    out(terr, 'terrain-christmas.png')

    trees = np.concatenate([fir(96, 128, 4, 3, .3), fir(96, 128, 5, 8, .95, ornaments=False, topper=False)], 1)
    out(trees, 'trees-christmas.png')
    out(fir(144, 200, 6, 12, .2, gifts=True), 'xmas-tree.png')
    out(decor(), 'xmas-decor.png')

    for k, b in enumerate(S.BUILDINGS):
        src = L(b)
        a = S.season_building(src, 'winter', 51 + k)
        green_pines(src, a)
        warm_windows(src, a)
        warm_snow(a)
        if b == 'school':
            h, s, v = S.to_hsv(src[..., :3])
            cool = (src[..., 3] > .05) & (h > .48) & (h < .68) & (s > .05)
            yy, xx = np.mgrid[:src.shape[0], :src.shape[1]]
            dome = cool & (xx < 192) & (yy > 158) & (yy < 276) & (yy < 276 - (xx - 113).clip(0) * 1.25)
            a[dome, :3] = (np.clip(.70 + v[dome, None] * .32, 0, 1)) * WARM_SNOW
            tower = cool & (xx > 228) & (xx < 300) & (yy > 18) & (yy < 52)
            a[tower, :3] = SNOW[0] * .98
            side = cool & ~dome & (xx > 112) & (xx < 281) & (yy > 66) & (v > .35)
            a[side, :3] = np.clip(S.hexrgb('#ffc968') * (v[side, None] * .55 + .5), 0, 1)   # west wing windows
            front = lambda x0, x1, y, p: swag(a, x0, x1, y, 4, 27, p)
            front(282, 592, 68, 0)
            front(624, 763, 68, 2)
            front(282, 408, 110, 1)
            front(472, 592, 110, 3)
            front(652, 763, 110, 1)
            swag(a, 6, 112, 270, 4, 27, 2)
            wreath(a, 492, 146, 7)
            wreath(a, 607, 88, 6)
            wreath(a, 59, 262, 7)
        elif b == 'school-annex':
            swag(a, 4, 183, 78, 4, 27)
            wreath(a, 27, 110, 5)
        out(a, f'{b}-christmas.png')

    g = S.season_ground(L('school-ground'), 'winter')
    g[..., :3] = np.clip(g[..., :3] * np.array([1.045, 1.0, .985]), 0, 1)
    out(g, 'school-ground-christmas.png')
    out(interior(L('interior-tiles')), 'interior-tiles-christmas.png')
    return written


if __name__ == '__main__':
    d = Path(__file__).resolve().parents[1] / 'components' / 'explore' / 'assets'
    print(len(build(d)), 'christmas images')
