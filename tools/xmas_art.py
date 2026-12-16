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
    wreath(a, 7 * T + 15, 12, 5)                                    # wreath on the classroom doors
    return a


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
