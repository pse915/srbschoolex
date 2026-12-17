"""서라벌 탐방 — 기념일·명절·학교 행사 테마 그림 (크리스마스 장식과 같은 자리, 같은 크기).

Writes theme-<id>.png (224x128, same slots as xmas-decor.png) and theme-<id>-big.png (144x200) for
samil 삼일절, liberation 광복절, seollal 설날, chuseok 추석, summer 여름방학, winter 겨울방학,
graduation 졸업식, opening 입학·개학, festival 목련제. All original pixel art drawn here.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

import season_art as S
from xmas_art import DECOR, ball, disc, fir, line, px, rect, RED, GOLD, GOLD_L, GOLD_D

H = S.hexrgb
WHITE, INK, SKIN, WOOD, IRON = H('#fffdf8'), H('#2c2630'), H('#f6c9a6'), H('#7a4e30'), H('#3a3f4a')
TR, TB = H('#cd2e3a'), H('#0f4c9c')                     # 태극 빨강·파랑
PINK, ROSE, LEAF, LEAF_D = H('#f6b3cf'), H('#b81f55'), H('#4c9a4c'), H('#2d6b3a')
LEAVES = [LEAF_D, LEAF, H('#6cb45c')]


# ---------- 태극기: 국기 규격(3:2, 태극 지름 = 세로의 1/2, 4괘)대로 계산해서 줄인다 ----------
def flag_color(x, y):                                    # x 0..3, y 0..2 -> rgb
    X, Y = x - 1.5, y - 1.0
    d, r = 1.0, 0.5
    c, s = 3 / 13 ** .5, 2 / 13 ** .5
    u, v = X * c + Y * s, -X * s + Y * c                 # u: 왼쪽 위 → 오른쪽 아래 대각선
    if u * u + v * v <= r * r:
        red = v < 0
        if (u + r / 2) ** 2 + v * v <= (r / 2) ** 2:
            red = True
        elif (u - r / 2) ** 2 + v * v <= (r / 2) ** 2:
            red = False
        return TR if red else TB
    # 건(왼쪽 위) 곤(오른쪽 아래) 감(오른쪽 위) 리(왼쪽 아래)
    for cx, cy, bars in ((-c, -s, (1, 1, 1)), (c, s, (0, 0, 0)), (c, -s, (0, 1, 0)), (-c, s, (1, 0, 1))):
        a, b = X * cx + Y * cy, -X * cy + Y * cx          # a: 가운데에서 바깥으로
        if .75 * d <= a <= .75 * d + d / 3 and abs(b) <= d / 4:
            k = a - .75 * d
            n = int(k // (d / 8))
            if n < 3 and k - n * d / 8 <= d / 12 and (bars[n] or abs(b) > d / 48):
                return INK * .4
    return WHITE


def taegeukgi(a, x0, y0, w, wave=0.0, phase=0.0):
    h, n = round(w * 2 / 3), 5
    for i in range(w):
        dy = int(round(wave * np.sin(i / w * 2 * np.pi + phase)))
        sh = 1 - .1 * max(0, np.cos(i / w * 2 * np.pi + phase)) * (wave > 0)
        for j in range(h):
            c = sum(flag_color((i + (p + .5) / n) / w * 3, (j + (q + .5) / n) / h * 2) for p in range(n) for q in range(n)) / n ** 2
            if i in (0, w - 1) or j in (0, h - 1):
                c = c * .86
            px(a, x0 + i, y0 + j + dy, np.clip(c * sh, 0, 1))


def flower(a, x, y, col=PINK, eye=ROSE, r=3, dot=GOLD):
    for k in range(5):
        g = k * 2 * np.pi / 5 - np.pi / 2
        disc(a, x + np.cos(g) * r * .75, y + np.sin(g) * r * .75, r * .68, r * .68, col)
    disc(a, x, y, r * .48, r * .48, eye)
    px(a, int(round(x)), int(round(y)), dot)
    if r > 5:
        line(a, int(x), int(y), int(x), int(y - r * .5), dot, max(1, int(r / 5)))


def pot(a, x, y, w, h, c, band=GOLD):
    rect(a, x, y, w, h, c)
    rect(a, x - 1, y, w + 2, 3, np.clip(c * 1.12, 0, 1))
    rect(a, x + w - 3, y + 3, 3, h - 3, c * .78)
    rect(a, x, y + h // 2, w, 2, band)


def foliage(a, cx, cy, rx, ry, cols, seed, n=26):
    rng = np.random.default_rng(seed)
    blobs = [(cx + np.cos(t) * rx * m, cy + np.sin(t) * ry * m, min(rx, ry) * .42) for t, m in zip(rng.random(n) * 6.3, rng.random(n) ** .5 * .68)]
    for bx, by, br in sorted(blobs, key=lambda b: b[1]):
        for y in range(int(by - br), int(by + br) + 1):
            for x in range(int(bx - br), int(bx + br) + 1):
                u, v = (x - bx) / br, (y - by) / br
                if u * u + v * v <= 1 + (rng.random() - .5) * .3:
                    k = 1.5 - u * .9 - v * 1.1 + (rng.random() - .5) * 1.2
                    px(a, x, y, cols[int(np.clip(k, 0, len(cols) - 1))])


def big_tree(cols, seed, trunk=WOOD, cy=76, rx=62, ry=58):
    a = np.zeros((200, 144, 4))
    for y in range(96, 196):
        w = 7 + max(0, (y - 176)) * .35
        for x in range(int(72 - w), int(72 + w) + 1):
            px(a, x, y, trunk * (1.15 if x < 70 else .82) * (.95 + ((x * 7 + y * 3) % 5) * .02))
    for s in (-1, 1):
        line(a, 70, 128, 70 + s * 30, 98, trunk * .9, 5)
    foliage(a, 72, cy, rx, ry, cols, seed, 44)
    return a


def on_tree(seed, n, rx=50, ry=46, cy=78):
    rng = np.random.default_rng(seed)
    out = []
    for _ in range(5000):
        x, y = rng.random() * 2 - 1, rng.random() * 2 - 1
        p = (int(72 + x * rx), int(cy + y * ry))
        if len(out) < n and x * x + y * y < 1 and all((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 > 170 for q in out):
            out.append(p)
    return out


def person(a, hair, top, low, skirt=True, up=True, shoe=INK, stripes=None, ribbon=None, long=True, cx=20):
    if skirt:
        for j in range(13):
            w = 8 + j // 2
            rect(a, cx - w, 31 + j, w * 2, 1, low * (1 if j % 5 else .92))
            rect(a, cx + w - 3, 31 + j, 3, 1, low * .82)
        rect(a, cx - 6, 44, 4, 3, shoe)
        rect(a, cx + 2, 44, 4, 3, shoe)
    else:
        rect(a, cx - 7, 32, 6, 12, low)
        rect(a, cx + 1, 32, 6, 12, low * .86)
        rect(a, cx - 8, 44, 7, 3, shoe)
        rect(a, cx + 1, 44, 7, 3, shoe)
    rect(a, cx - 8, 22, 16, 11, top)
    rect(a, cx + 5, 22, 3, 11, top * .84)
    for s in (-1, 1):
        x0, x1, y1 = cx + s * 8, cx + s * 14, 15 if up else 31
        line(a, x0 - 2, 23, x1 - 2, y1, top, 4)
        for k, c in enumerate(stripes or ()):
            t = (k + 1) / (len(stripes) + 1)
            rect(a, int(x0 - 2 + (x1 - x0) * t), int(23 + (y1 - 23) * t), 4, 2, c)
        rect(a, x1 - 1, y1 - 3 if up else y1 + 3, 3, 3, SKIN)
    if ribbon is not None:
        line(a, cx - 3, 22, cx, 26, WHITE)
        line(a, cx + 3, 22, cx, 26, WHITE)
        rect(a, cx, 26, 2, 8, ribbon)
        rect(a, cx - 3, 26, 4, 2, ribbon)
    if long:
        rect(a, cx - 9, 13, 18, 12, hair * .85)
    disc(a, cx, 14, 8.5, 8.5, hair)
    disc(a, cx, 16, 7, 6.5, SKIN, 1.02, .93)
    rect(a, cx - 6, 8, 12, 4, hair)
    rect(a, cx - 4, 15, 2, 3, INK)
    rect(a, cx + 3, 15, 2, 3, INK)
    rect(a, cx - 1, 20, 3, 1, H('#c8544c'))
    for dx in (-6, 5):
        rect(a, cx + dx, 18, 2, 1, H('#f09a8a'))


def balloon(a, x, y, c, r=6, to=None):
    if to:
        line(a, x, int(y + r), to[0], to[1], H('#8a7f88'))
    disc(a, x, y, r, r * 1.2, c, 1.12, .8)
    rect(a, int(x - r * .45), int(y - r * .6), 2, 2, WHITE)
    rect(a, x - 1, int(y + r * 1.2), 3, 1, c * .7)


def text(a, s, x, y, size, c):
    f = ImageFont.truetype('C:/Windows/Fonts/malgunbd.ttf', size)
    im = Image.new('1', (a.shape[1], a.shape[0]))
    d = ImageDraw.Draw(im)
    d.fontmode = '1'
    b = d.textbbox((0, 0), s, font=f)
    d.text((x - (b[0] + b[2]) // 2, y - (b[1] + b[3]) // 2), s, font=f, fill=1)
    for j, i in zip(*np.nonzero(np.array(im))):
        px(a, i, j, c)


def banner(a, s, c, ink, size=19):
    rect(a, 6, 4, 3, 43, WOOD)
    rect(a, 71, 4, 3, 43, WOOD * .85)
    for x in range(3, 77):
        y = int(round(1.5 * np.sin(x / 74 * 6.3)))
        rect(a, x, 6 + y, 1, 25, c)
        rect(a, x, 6 + y, 1, 2, c * .75)
        rect(a, x, 29 + y, 1, 2, c * .75)
    text(a, s, 40, 19, size, ink)


def lucky(a, x, y, r, c, band=GOLD):
    """복주머니"""
    disc(a, x, y, r, r * .9, c, 1.12, .8)
    for j in range(int(r * .7)):
        w = r * .35 + j * .35
        rect(a, int(x - w), int(y - r * 1.35) + j, int(w * 2), 1, np.clip(c * 1.08, 0, 1))
    rect(a, int(x - r * .55), int(y - r * .85), int(r * 1.1), max(1, int(r / 5)), band)
    if r > 5:
        disc(a, x, y + r * .15, r * .42, r * .42, GOLD_L)
        disc(a, x, y + r * .15, r * .2, r * .2, c * .8)
        line(a, int(x - 1), int(y - r * .8), int(x - r * .5), int(y - r * .2), band)
        line(a, int(x + 1), int(y - r * .8), int(x + r * .5), int(y - r * .1), band)


def cheongsa(a, x, y, s=1.0):
    """청사초롱: 위 빨강, 아래 파랑"""
    w, h = int(7 * s), int(10 * s)
    rect(a, x - w + 1, y - 2, w * 2 - 2, 2, GOLD_D)
    for j in range(h * 2):
        k = w - (1 if j in (0, h * 2 - 1) else 0)
        c = H('#d8323c') if j < h else H('#2a5cae')
        for i in range(-k, k):
            px(a, x + i, y + j, np.clip(c * (1.25 - abs(i + 2) / w * .4), 0, 1))
    rect(a, x - w + 1, y + h * 2, w * 2 - 2, 2, GOLD_D)
    rect(a, x, y + h * 2 + 2, 1, 5, GOLD)


def dove(a, x, y, c=WHITE, s=1.0):
    for k in range(4):
        line(a, int(x - 7 * s), int(y + k), int(x - 15 * s), int(y - 1 + k * 2), c * .88)
    disc(a, x, y, 9 * s, 5 * s, c, 1, .86)
    disc(a, x + 9 * s, y - 5 * s, 4 * s, 4 * s, c, 1, .9)
    line(a, int(x + 12 * s), int(y - 5 * s), int(x + 15 * s), int(y - 4 * s), GOLD, 2)
    px(a, int(x + 10 * s), int(y - 6 * s), INK)
    for k in range(int(12 * s)):
        line(a, int(x - 3 * s + k * .4), int(y - 2), int(x - 8 * s + k * 1.2), int(y - 14 * s + k * .5), c * (.95 - .012 * k))


def maehwa(a, x, y, h, seed, petals, n=16):
    rng = np.random.default_rng(seed)
    tips = []
    line(a, x, y, x - 2, y - h // 2, WOOD * .8, 3)
    for dx, top in ((-13, .8), (-5, 1), (6, .95), (14, .72)):
        line(a, x - 1, int(y - h * .45), x + dx, int(y - h * top), WOOD * .8, 2)
        tips += [(x + dx * t, y - h * (.45 + (top - .45) * t)) for t in (.45, .75, 1)]
    for k in range(n):
        fx, fy = tips[k % len(tips)]
        flower(a, fx + rng.integers(-4, 5), fy + rng.integers(-4, 5), petals[k % len(petals)], ROSE, 2.6)


def cap(a, x, y, s=1.0, c=INK):
    """학사모"""
    rect(a, int(x - 8 * s), int(y + 3 * s), int(16 * s), int(6 * s), c)
    for j in range(int(-6 * s), int(6 * s) + 1):
        w = int((1 - abs(j) / (6 * s + 1)) * 16 * s)
        rect(a, x - w, y + j, w * 2, 1, c * (1.6 if j < 0 else 1.2))
    line(a, x, y, int(x + 13 * s), int(y + 2 * s), GOLD)
    rect(a, int(x + 12 * s), int(y + 2 * s), 2, int(9 * s), GOLD)


def bouquet(a, x, y, cols, s=1.0):
    for j in range(int(14 * s)):
        w = (14 * s - j) * .5
        rect(a, int(x - w), int(y - 14 * s + j), int(w * 2), 1, WHITE * (.97 if j % 4 else .88))
    rect(a, int(x - 3 * s), int(y - 6 * s), int(6 * s), 2, TR)
    for k, (dx, dy) in enumerate(((-7, -15), (0, -19), (7, -15), (-3, -13), (4, -13), (-1, -16), (-8, -20), (8, -20), (0, -25))):
        if k % 3 == 2:
            disc(a, x + dx * s, y + dy * s + 2, 3 * s, 3 * s, LEAF)
        flower(a, x + dx * s, y + dy * s, cols[k % len(cols)], GOLD, 3.4 * s)


def lamp_pole(a, c1, c2):
    rect(a, 11, 10, 3, 66, c1)
    rect(a, 11, 10, 1, 66, np.clip(c1 * 1.3, 0, 1))
    rect(a, 7, 73, 11, 5, c1 * .8)
    for y in range(38, 72):
        for x in range(11, 14):
            if (x + y) % 8 < 3:
                px(a, x, y, c2)


def flag_hand(a, x, w, left=False):
    line(a, x, 13, x, 1, WOOD)
    taegeukgi(a, x - w + 1 if left else x + 1, 0, w)


def flag_stick(a, base):
    line(a, 3, 6, 3, 37, WOOD, 2)
    taegeukgi(a, 4, 4, 20, .8)
    disc(a, 4, 38, 5, 1.5, base)


# ---------- 테마마다 열 자리 ----------
def samil(c):
    a = c('santa')
    person(a, INK, WHITE, H('#e9e4da'), ribbon=TB)
    flag_hand(a, 34, 18, True)
    a = c('snowman')
    person(a, INK, WHITE, H('#2c2f3c'), ribbon=INK * 1.4)
    flag_hand(a, 5, 18)
    a = c('gifts')
    for x, y in ((8, 24), (18, 20), (29, 25), (38, 21), (24, 12), (13, 12)):
        disc(a, x, y + 4, 6, 4, LEAF)
        flower(a, x, y, WHITE if x % 3 else PINK, ROSE, 5.5)
    flag_stick(c('cane'), H('#b9b2a6'))
    a = c('lamp')
    lamp_pole(a, H('#e9e4da'), TB)
    taegeukgi(a, 0, 6, 24, 1)
    disc(a, 12, 4, 3, 3, GOLD)
    a = c('deer')
    rect(a, 22, 42, 2, 7, GOLD_D)
    rect(a, 26, 42, 2, 7, GOLD_D)
    dove(a, 24, 36, WHITE, 1.15)
    banner(c('sleigh'), '만세', WHITE, TB, 21)
    a = c('tree')
    maehwa(a, 22, 52, 44, 4, (WHITE, H('#ffe3ec')))
    pot(a, 13, 50, 18, 12, H('#8a97a8'), TB)
    taegeukgi(c('bells'), 3, 5, 34, 1.4)


def liberation(c):
    a = c('santa')
    person(a, INK, H('#e8f0fa'), TB, False, long=False)
    flag_hand(a, 34, 18, True)
    a = c('snowman')
    person(a, H('#4a2f26'), H('#fbe3ec'), ROSE, ribbon=ROSE)
    flag_hand(a, 5, 18)
    a = c('gifts')
    for k in range(9):
        g = np.pi + k * np.pi / 8
        x, y = 24 + np.cos(g) * 18, 27 + np.sin(g) * 18
        disc(a, x + 2, y + 2, 4, 4, LEAF)
        flower(a, x, y, PINK if k % 2 else WHITE, ROSE, 4.6)
    rect(a, 12, 19, 24, 12, WHITE)
    text(a, '8.15', 24, 25, 10, TB)
    flag_stick(c('cane'), H('#8f9a7c'))
    a = c('lamp')
    lamp_pole(a, WHITE, TR)
    taegeukgi(a, 0, 6, 24, 1)
    flower(a, 12, 30, PINK, ROSE, 6)
    disc(a, 12, 4, 3, 3, GOLD)
    a = c('deer')
    dove(a, 24, 24, WHITE, 1.2)
    dove(a, 15, 44, H('#e6eef6'), .7)
    banner(c('sleigh'), '광복절', TB, WHITE, 20)
    a = c('tree')
    foliage(a, 22, 28, 20, 22, LEAVES, 6, 18)
    for x, y in ((10, 22), (20, 12), (33, 20), (14, 36), (28, 33), (22, 24)):
        flower(a, x, y, PINK, ROSE, 5)
    pot(a, 13, 50, 18, 12, TB, WHITE)
    flower(c('bells'), 20, 18, PINK, ROSE, 14)


SAEK = [H('#e24a4a'), H('#f4c23c'), H('#3f9a5c'), H('#3a6cc0')]


def gat(a):
    """갓"""
    rect(a, 13, 4, 14, 4, INK)
    rect(a, 15, 0, 10, 5, INK * 1.3)
    rect(a, 7, 7, 26, 2, INK)


def lantern_pole(a):
    lamp_pole(a, WOOD, WOOD * 1.3)
    line(a, 3, 12, 21, 12, WOOD, 2)
    cheongsa(a, 5, 17, .6)
    cheongsa(a, 19, 17, .6)
    rect(a, 9, 6, 7, 4, WOOD)


def seollal(c):
    a = c('santa')
    person(a, INK, H('#3a6cc0'), H('#efe6d6'), False, False, stripes=SAEK, ribbon=TR, long=False)
    gat(a)
    a = c('snowman')
    person(a, INK, H('#f6d25c'), H('#d23a52'), True, False, stripes=SAEK, ribbon=H('#3f9a5c'))
    rect(a, 14, 5, 12, 3, TR)
    disc(a, 20, 4, 3, 2, GOLD)
    a = c('gifts')
    lucky(a, 12, 20, 10, H('#d23a3a'))
    lucky(a, 35, 20, 10, H('#2f62b4'))
    lucky(a, 24, 23, 8, H('#3f9a5c'))
    a = c('cane')                                                    # 방패연
    rect(a, 3, 2, 18, 24, WHITE)
    rect(a, 3, 2, 18, 5, TR)
    rect(a, 3, 21, 18, 5, TB)
    line(a, 3, 2, 20, 25, WOOD)
    line(a, 20, 2, 3, 25, WOOD)
    disc(a, 12, 14, 4.5, 4.5, GOLD)
    line(a, 12, 26, 9, 38, H('#9a8f88'))
    rect(a, 6, 30, 5, 2, TR)
    rect(a, 8, 35, 5, 2, GOLD)
    lantern_pole(c('lamp'))
    a = c('deer')                                                    # 까치
    line(a, 10, 33, 0, 22, TB * .6, 3)
    rect(a, 18, 40, 2, 10, IRON)
    rect(a, 24, 40, 2, 10, IRON)
    disc(a, 20, 34, 12, 7, INK, 1.4, 1)
    disc(a, 23, 37, 8, 4, WHITE)
    disc(a, 34, 25, 6, 6, INK, 1.4, 1)
    line(a, 39, 25, 45, 26, IRON, 2)
    rect(a, 35, 23, 2, 2, WHITE)
    rect(a, 14, 31, 8, 3, H('#2f62b4'))
    a = c('sleigh')                                                  # 윷놀이
    for j in range(26):
        rect(a, 4 + j // 2, 46 - j, 72 - j, 1, H('#e8d2a0') * (1 if j else .7))
    for k in range(6):
        rect(a, 14 + k * 10, 43, 3, 2, H('#8a5a34'))
        rect(a, 19 + k * 8, 23, 3, 2, H('#8a5a34'))
    for k, (x, y) in enumerate(((14, 36), (28, 29), (42, 37), (52, 28))):
        line(a, x, y + 4, x + 14, y - 3, H('#f2e2bc'), 4)
        line(a, x + 1, y + 7, x + 15, y, WOOD, 1)
        if k % 2:
            for t in (3, 7, 11):
                rect(a, x + t, y + 4 - t // 2, 2, 2, INK)
    lucky(a, 40, 13, 8, H('#d23a3a'))
    a = c('tree')
    maehwa(a, 22, 52, 46, 9, (H('#ffd3df'), H('#ff9fb8'), WHITE))
    lucky(a, 9, 38, 5.5, H('#d23a3a'))
    lucky(a, 36, 36, 5.5, H('#2f62b4'))
    pot(a, 13, 50, 18, 12, H('#8f3a34'))
    lucky(c('bells'), 20, 21, 13, H('#d23a3a'))


def chuseok(c):
    a = c('santa')
    person(a, INK, H('#6a9a5c'), H('#f0e6d0'), False, False, stripes=SAEK, ribbon=H('#8f3a34'), long=False)
    gat(a)
    a = c('snowman')                                                 # 허수아비
    rect(a, 19, 18, 3, 29, WOOD)
    rect(a, 3, 22, 34, 3, WOOD)
    rect(a, 10, 20, 20, 16, H('#3f6cae'))
    rect(a, 3, 20, 8, 7, H('#3f6cae'))
    rect(a, 29, 20, 8, 7, H('#335a94'))
    for x in (1, 37):
        line(a, x, 24, x + 1, 29, GOLD)
    rect(a, 13, 26, 5, 5, GOLD)
    rect(a, 23, 29, 5, 5, TR)
    disc(a, 20, 13, 7, 7, H('#f2deb0'))
    rect(a, 16, 12, 2, 2, INK)
    rect(a, 23, 12, 2, 2, INK)
    line(a, 17, 17, 23, 17, TR)
    for j in range(8):
        rect(a, 17 - j, j, 6 + j * 2, 1, GOLD * (1 if j % 2 else .85))
    for x in range(11, 30, 3):
        rect(a, x, 36, 1, 4, GOLD)
    a = c('gifts')                                                   # 송편
    disc(a, 24, 25, 22, 6, WOOD, 1.25, .8)
    disc(a, 24, 23, 20, 5, WOOD * 1.35)
    for k, (x, y) in enumerate(((12, 20), (21, 21), (30, 21), (38, 20), (16, 14), (25, 14), (33, 14), (21, 8), (29, 8))):
        disc(a, x, y, 6, 4, [WHITE, H('#a8cc8c'), H('#f4b8c4')][k % 3])
        line(a, x - 4, y - 1, x + 4, y - 1, H('#b9a898'))
    a = c('cane')                                                    # 코스모스
    for x, y, p in ((6, 10, PINK), (14, 6, WHITE), (18, 15, H('#e86a9a')), (10, 20, H('#f4a0c0'))):
        line(a, x, y, 11, 38, LEAF)
        flower(a, x, y, p, GOLD, 4.6)
    lantern_pole(c('lamp'))
    a = c('deer')                                                    # 떡방아 찧는 토끼
    for x in (13, 20):
        rect(a, x, 8, 4, 13, WHITE)
        rect(a, x + 1, 10, 2, 9, PINK)
    disc(a, 15, 39, 9, 10, WHITE, 1, .88)
    disc(a, 18, 25, 7, 7, WHITE, 1, .9)
    rect(a, 20, 24, 2, 2, INK)
    px(a, 24, 27, ROSE)
    rect(a, 9, 33, 13, 7, H('#d88a3a'))
    rect(a, 37, 14, 3, 22, WOOD * .8)
    rect(a, 35, 8, 7, 9, WOOD * 1.2)
    line(a, 20, 33, 36, 27, WHITE, 3)
    rect(a, 33, 36, 13, 13, WOOD)
    rect(a, 31, 34, 17, 4, WOOD * 1.25)
    a = c('sleigh')                                                  # 과일 소반
    line(a, 14, 38, 10, 44, H('#8f3a24'), 4)
    line(a, 62, 38, 66, 44, H('#8f3a24'), 4)
    for x, y, r, k in ((21, 16, 7, '#e0b45a'), (47, 18, 6, '#f08038'), (15, 26, 7, '#d8a84a'), (28, 26, 7, '#d8a84a'), (42, 27, 6, '#e8702a'), (53, 27, 6, '#e8702a'), (65, 26, 7, '#c8342c')):
        disc(a, x, y, r, r * .95, H(k), 1.15, .82)
        rect(a, x - 1, y - r - 1, 2, 3, LEAF_D)
    rect(a, 6, 32, 68, 4, H('#8f3a24'))
    rect(a, 8, 36, 64, 2, H('#6a2a1a'))
    a = c('tree')                                                    # 볏단
    for k in range(34):
        x = 5 + k
        m = int(22 + (x - 22) * .35)
        t, y = int(22 + (x - 22) * 1.15), 8 + abs(x - 22) // 2 + k % 3 * 2
        line(a, x, 60, m, 34, H('#d6a63c') * (.85 + (k % 4) * .06))
        line(a, m, 34, t, y, H('#e2b84c') * (.85 + (k % 3) * .07))
        disc(a, t, y + 1, 1.6, 4, H('#f0cc62'))
    rect(a, 14, 32, 17, 4, TR)
    a = c('bells')                                                   # 보름달
    disc(a, 20, 18, 15, 15, H('#ffe9a0'), 1.03, .95)
    disc(a, 14, 14, 3, 3, H('#f2d27c'))
    disc(a, 25, 22, 4, 3, H('#f2d27c'))
    disc(a, 9, 28, 8, 3, WHITE)
    disc(a, 30, 30, 9, 3, WHITE)


def summer(c):
    sea, sand = H('#2a8ac0'), H('#ecc884')
    a = c('santa')
    person(a, H('#5a3826'), H('#ffd34d'), sea, False, True, shoe=SKIN, long=False)
    for k in range(40):
        g = k / 40 * 2 * np.pi
        disc(a, 20 + np.cos(g) * 12, 33 + np.sin(g) * 4, 2.6, 2.6, TR if k // 5 % 2 else WHITE)
    a = c('snowman')                                                 # 모래성
    for x, y, w, h in ((14, 12, 12, 20), (4, 24, 32, 22), (2, 18, 9, 28), (29, 18, 9, 28)):
        rect(a, x, y, w, h, sand)
        rect(a, x + w - 3, y, 3, h, sand * .84)
        for t in range(0, w, 4):
            rect(a, x + t, y - 3, 2, 3, sand)
    rect(a, 16, 34, 8, 12, sand * .6)
    rect(a, 19, 0, 1, 10, WOOD)
    rect(a, 20, 0, 8, 5, TR)
    disc(a, 8, 30, 2, 2, WHITE)
    disc(a, 32, 34, 2, 2, PINK)
    a = c('gifts')                                                   # 수박
    disc(a, 14, 18, 13, 12.5, H('#2f8a48'), 1.1, .82)
    for x in (6, 12, 18, 23):
        line(a, x, 8 + abs(x - 14) // 2, x + (1 if x < 14 else -1), 28 - abs(x - 14) // 3, LEAF_D * .7, 2)
    for j in range(15):
        w = int((225 - j * j) ** .5)
        rect(a, 36 - w + 2, 15 + j, w * 2 - 6, 1, H('#e8404c') if j < 11 else WHITE if j < 12 else LEAF)
    for x, y in ((28, 18), (35, 20), (42, 18), (32, 23), (38, 23)):
        rect(a, x, y, 1, 2, INK)
    a = c('cane')                                                    # 아이스크림
    for j in range(17):
        rect(a, 12 - (17 - j) // 2, 22 + j, 17 - j, 1, H('#e0a45a') * (1 if j % 3 else .85))
    disc(a, 12, 18, 9, 7, PINK)
    disc(a, 12, 9, 7, 7, H('#fff0d0'))
    disc(a, 13, 2, 2, 2, TR)
    a = c('lamp')                                                    # 바람개비
    lamp_pole(a, WHITE, sea)
    for k, col in enumerate((TR, GOLD, sea, H('#4cae6c'))):
        g = k * np.pi / 2 + .4
        for t in range(12):
            for q in range(int(t * .6) + 1):
                px(a, int(12 + np.cos(g) * t - np.sin(g) * q), int(13 + np.sin(g) * t + np.cos(g) * q), col)
    disc(a, 12, 13, 2, 2, WHITE)
    a = c('deer')                                                    # 게
    crab, crab_d = H('#e8583c'), H('#c8442c')
    for s in (-1, 1):
        for k in range(3):
            line(a, 24 + s * 11, 40 + k * 2, 24 + s * (20 - k), 46 + k, crab_d, 2)
        line(a, 24 + s * 12, 34, 24 + s * 18, 26, crab_d, 3)
        disc(a, 24 + s * 18, 22, 5, 5, crab)
        for q in range(5):
            for t in range(-q // 2, q // 2 + 1):
                y, x = 20 - q, 24 + s * 18 + t
                a[y, x] = 0
        rect(a, 23 + s * 5, 24, 2, 8, crab_d)
        disc(a, 24 + s * 5, 24, 3, 3, WHITE)
        rect(a, 23 + s * 5, 23, 2, 2, INK)
    disc(a, 24, 38, 14, 8, crab)
    line(a, 20, 40, 28, 40, INK)
    a = c('sleigh')                                                  # 돛단배
    rect(a, 38, 1, 2, 31, WOOD)
    for j in range(26):
        rect(a, 41, 4 + j, 4 + j, 1, WHITE * (.97 if j % 6 else .85))
        rect(a, 36 - j * 3 // 4, 4 + j, j * 3 // 4 + 1, 1, GOLD)
    for j in range(13):
        rect(a, 8 + j, 32 + j, 62 - j * 2, 1, TR if j < 4 else WHITE if j < 9 else H('#2a6a9a'))
    for x in range(80):
        rect(a, x, 44 + int(round(np.sin(x * .5))), 1, 4, H('#4ab4dc'))
    a = c('tree')                                                    # 파라솔
    disc(a, 22, 60, 16, 3, sand)
    rect(a, 21, 14, 2, 46, WHITE * .9)
    for x in range(1, 43):
        u = (x - 22) / 21
        y0 = int(22 - 18 * max(0, 1 - u * u) ** .5)
        for y in range(y0, 25 - (x % 7 < 2)):
            px(a, x, y, (TR if int((u + 1) * 3.5) % 2 else WHITE) * (1 - .12 * (u > .3)))
    a = c('bells')                                                   # 해
    for k in range(12):
        g = k * np.pi / 6
        line(a, int(20 + np.cos(g) * 12), int(18 + np.sin(g) * 12), int(20 + np.cos(g) * 17), int(18 + np.sin(g) * 17), H('#ffb02e'), 2)
    disc(a, 20, 18, 11, 11, H('#ffd34d'))
    rect(a, 15, 15, 2, 3, INK)
    rect(a, 24, 15, 2, 3, INK)
    line(a, 16, 22, 24, 22, H('#d8702a'))


def winter(c, xmas):
    ice, blue, navy = H('#cfeaf8'), H('#3a78c0'), H('#2a3850')
    a = c('snowman')
    x, y, w, h = DECOR['snowman']
    a[:] = xmas[y:y + h, x:x + w]
    for lo, g, col in ((.6, .25, blue), (.4, .12, blue * .7)):
        a[(a[..., 0] > lo) & (a[..., 1] < g), :3] = col
    a = c('santa')
    person(a, H('#5a3826'), blue, H('#34405c'), False, True)
    rect(a, 12, 5, 16, 5, TR)
    rect(a, 14, 2, 12, 4, TR)
    disc(a, 20, 1, 3, 2, WHITE)
    rect(a, 12, 9, 16, 2, WHITE)
    rect(a, 12, 22, 16, 4, GOLD)
    rect(a, 23, 24, 4, 9, GOLD)
    for x in (9, 21):
        rect(a, x, 47, 10, 1, H('#8aa0b4'))
    a = c('gifts')                                                   # 눈덩이와 코코아
    for x, y in ((9, 25), (20, 25), (31, 25), (14, 17), (25, 17), (20, 9)):
        disc(a, x, y, 6.5, 6.5, WHITE, 1, .86)
    rect(a, 37, 18, 9, 11, TR)
    rect(a, 46, 21, 2, 5, TR * .8)
    rect(a, 37, 17, 9, 2, H('#6a3a22'))
    rect(a, 39, 10, 1, 5, WHITE)
    rect(a, 43, 11, 1, 4, WHITE)
    a = c('cane')                                                    # 스키
    for x, k in ((5, TR), (13, blue)):
        rect(a, x, 4, 5, 33, k)
        rect(a, x + 1, 1, 3, 3, k)
        rect(a, x, 14, 5, 3, WHITE)
        rect(a, x + 1, 20, 3, 5, INK)
    disc(a, 12, 37, 11, 1.8, WHITE)
    a = c('lamp')
    x, y, w, h = DECOR['lamp']
    a[:] = xmas[y:y + h, x:x + w]
    a[(a[..., 0] > .6) & (a[..., 1] < .3), :3] = ice
    a[24:41] = 0
    rect(a, 10, 22, 4, 20, H('#2c3a45'))
    flower(a, 12, 32, ice, WHITE, 6, WHITE)
    a = c('deer')                                                    # 펭귄
    line(a, 13, 30, 8, 40, navy, 3)
    line(a, 34, 30, 38, 40, navy, 3)
    disc(a, 24, 35, 12, 15, navy, 1.25, .9)
    disc(a, 24, 38, 8, 11, WHITE)
    disc(a, 24, 18, 10, 9, navy, 1.25, .9)
    disc(a, 24, 20, 7, 5, WHITE)
    rect(a, 19, 17, 2, 3, INK)
    rect(a, 27, 17, 2, 3, INK)
    rect(a, 22, 20, 5, 3, GOLD)
    rect(a, 16, 48, 7, 3, GOLD)
    rect(a, 26, 48, 7, 3, GOLD)
    rect(a, 15, 26, 19, 4, TR)
    rect(a, 28, 28, 4, 9, TR)
    a = c('sleigh')                                                  # 눈썰매
    disc(a, 40, 46, 38, 1.6, WHITE)
    disc(a, 26, 19, 7, 7, WHITE, 1, .86)
    disc(a, 40, 18, 8, 8, WHITE, 1, .86)
    rect(a, 50, 12, 12, 12, TR)
    rect(a, 55, 12, 2, 12, GOLD)
    rect(a, 10, 30, 56, 5, H('#d89a4a'))
    rect(a, 10, 24, 56, 4, H('#e8b060'))
    rect(a, 18, 35, 3, 8, blue)
    rect(a, 54, 35, 3, 8, blue)
    line(a, 6, 43, 68, 43, blue, 2)
    line(a, 68, 43, 76, 34, blue, 2)
    line(a, 76, 34, 72, 24, blue, 2)
    c('tree')[:] = fir(44, 64, 3, 5, .95, ornaments=False, topper=False)
    a = c('bells')                                                   # 눈 결정
    for k in range(6):
        g = k * np.pi / 3 + np.pi / 6
        line(a, 20, 18, int(20 + np.cos(g) * 16), int(18 + np.sin(g) * 16), WHITE, 2)
        mx, my = 20 + np.cos(g) * 9, 18 + np.sin(g) * 9
        for s in (-.8, .8):
            line(a, int(mx), int(my), int(mx + np.cos(g + s) * 6), int(my + np.sin(g + s) * 6), ice, 2)


def graduation(c):
    cols = (H('#f06a8a'), H('#ffd35c'), WHITE, H('#b48ae0'))
    gown = H('#3a2f66')
    a = c('santa')
    person(a, INK, gown, gown, True, True, long=False)
    rect(a, 18, 23, 4, 18, GOLD)
    cap(a, 20, 6, .95)
    rect(a, 29, 8, 10, 4, WHITE)
    rect(a, 33, 8, 2, 4, TR)
    a = c('snowman')
    person(a, H('#5a3826'), gown, gown, True, False)
    rect(a, 18, 23, 4, 18, GOLD)
    cap(a, 20, 6, .95)
    bouquet(a, 20, 43, cols, .62)
    a = c('gifts')
    bouquet(a, 12, 31, cols, .85)
    bouquet(a, 36, 31, cols[::-1], .85)
    bouquet(a, 24, 32, cols[1:] + cols[:1], 1)
    a = c('cane')                                                    # 졸업장
    line(a, 4, 32, 14, 6, WHITE, 7)
    line(a, 10, 33, 20, 7, WHITE * .85, 2)
    rect(a, 7, 18, 11, 4, TR)
    rect(a, 7, 22, 3, 9, TR)
    rect(a, 14, 22, 3, 8, TR * .85)
    a = c('lamp')
    lamp_pole(a, H('#e6dcf0'), H('#7a5ab8'))
    for x, y, k in ((5, 17, H('#b48ae0')), (18, 16, H('#f06a8a')), (12, 8, GOLD)):
        balloon(a, x, y, k, 5, (12, 34))
    a = c('deer')                                                    # 학사모 쓴 곰 인형
    fur = H('#c08a54')
    for x, y, rx, ry, k in ((24, 39, 12, 11, 1), (24, 41, 7, 7, 1.25), (15, 15, 4, 4, 1), (33, 15, 4, 4, 1), (24, 22, 11, 9, 1), (24, 26, 5, 4, 1.28), (14, 47, 5, 3, 1), (34, 47, 5, 3, 1), (12, 37, 4, 5, 1), (36, 37, 4, 5, 1)):
        disc(a, x, y, rx, ry, fur * k)
    rect(a, 22, 24, 4, 2, INK)
    rect(a, 18, 20, 2, 3, INK)
    rect(a, 28, 20, 2, 3, INK)
    cap(a, 24, 10, .85)
    rect(a, 19, 31, 10, 3, TR)
    banner(c('sleigh'), '졸업 축하', H('#5a3f9c'), H('#ffe9a0'), 15)
    a = c('tree')                                                    # 축하 화환
    line(a, 22, 30, 10, 62, WOOD, 2)
    line(a, 22, 30, 33, 62, WOOD, 2)
    disc(a, 22, 20, 19, 18, LEAF)
    for k in range(22):
        flower(a, 22 + np.cos(k * 2.4) * k ** .5 * 3.6, 20 + np.sin(k * 2.4) * k ** .5 * 3.4, cols[k % 4], GOLD, 4)
    rect(a, 10, 38, 24, 12, WHITE)
    text(a, '축하', 22, 44, 11, TR)
    cap(c('bells'), 20, 14, 1.15)


def opening(c):
    navy, yel = H('#2c4a80'), H('#ffcf3c')
    for n, bag, hair, skirt in (('santa', TR, INK, False), ('snowman', H('#e86a9a'), H('#5a3826'), True)):
        a = c(n)
        rect(a, 9, 23, 22, 13, bag)
        person(a, hair, WHITE, navy, skirt, True, long=skirt, ribbon=TR)
        rect(a, 12, 4, 16, 5, yel)
        rect(a, 9, 8, 22, 2, yel * .9)
    a = c('gifts')                                                   # 책과 사과
    for x, y, w, col in ((4, 24, 36, TB), (7, 17, 32, TR), (3, 10, 34, H('#4c9a5c'))):
        rect(a, x, y, w, 7, col)
        rect(a, x + 4, y + 2, w - 4, 3, WHITE)
    disc(a, 22, 5, 4, 4.5, TR)
    rect(a, 22, 0, 1, 2, WOOD)
    rect(a, 42, 12, 2, 18, yel)
    rect(a, 45, 14, 2, 16, H('#4ab4dc'))
    a = c('cane')                                                    # 연필
    for j in range(10):
        rect(a, 12 - j // 2, j, max(1, j // 2 * 2), 1, INK if j < 4 else H('#f2d9b0'))
    rect(a, 8, 10, 8, 24, yel)
    rect(a, 13, 10, 3, 24, yel * .82)
    rect(a, 8, 32, 8, 2, H('#b8bcc4'))
    rect(a, 8, 34, 8, 4, PINK)
    a = c('lamp')
    lamp_pole(a, WHITE, H('#3a9a6c'))
    for x, y, k in ((5, 17, H('#4ab4dc')), (18, 16, H('#f48aa8')), (12, 8, yel)):
        balloon(a, x, y, k, 5, (12, 34))
    a = c('deer')                                                    # 병아리
    rect(a, 18, 46, 2, 5, H('#f08a2c'))
    rect(a, 26, 46, 2, 5, H('#f08a2c'))
    disc(a, 22, 36, 14, 12, yel, 1.08, .88)
    disc(a, 30, 20, 10, 9.5, yel, 1.08, .9)
    rect(a, 33, 17, 3, 3, INK)
    rect(a, 39, 20, 5, 3, H('#f08a2c'))
    disc(a, 20, 36, 7, 5, yel * .88)
    rect(a, 3, 27, 11, 13, TR)
    rect(a, 5, 32, 7, 2, WHITE)
    disc(a, 28, 10, 2, 3, yel)
    a = c('sleigh')                                                  # 학교 버스
    rect(a, 4, 8, 64, 4, yel)
    rect(a, 4, 10, 70, 28, yel)
    rect(a, 4, 27, 70, 2, INK)
    for x, hair in ((9, INK), (23, H('#5a3826')), (37, INK), (51, None)):
        rect(a, x, 14, 11, 10, H('#bfe4f4'))
        if hair is not None:
            rect(a, x + 3, 16, 5, 8, SKIN)
            rect(a, x + 3, 15, 5, 3, hair)
    rect(a, 65, 14, 8, 12, H('#bfe4f4'))
    rect(a, 72, 31, 5, 7, IRON)
    text(a, '서라벌', 39, 33, 10, INK)
    for x in (15, 61):
        disc(a, x, 39, 7, 7, INK)
        disc(a, x, 39, 3, 3, H('#b8bcc4'))
    a = c('tree')                                                    # 튤립 화분
    for s in (-1, 1):
        line(a, 22, 50, 22 + s * 14, 34, LEAF_D, 3)
    for k, (x, y) in enumerate(((10, 24), (17, 13), (25, 22), (32, 12), (37, 27))):
        col = (TR, yel, H('#f48aa8'))[k % 3]
        line(a, x, y, 22 + (x - 22) // 3, 50, LEAF, 2)
        disc(a, x, y, 5, 6, col)
        for t in (0, 4, 8):
            rect(a, x - 5 + t, y - 7, 2, 4, col)
    pot(a, 12, 48, 20, 14, H('#d8784a'), WHITE)
    a = c('bells')                                                   # 학교 종
    disc(a, 20, 3, 3, 3, TR)
    disc(a, 20, 31, 3, 3, GOLD_D)
    disc(a, 20, 14, 10, 11, GOLD, 1.12, .84)
    rect(a, 9, 18, 23, 6, GOLD)
    rect(a, 7, 24, 27, 4, GOLD_D)
    rect(a, 14, 9, 2, 10, GOLD_L)


def magnolia(a, x, y, r, c=H('#fffaf4'), tint=H('#f0b4cc')):
    """목련 한 송이: 위로 벌어진 도톰한 꽃잎"""
    for dx, dy, w, h, k in ((-.75, -.15, .42, .75, .9), (.75, -.15, .42, .75, .84), (-.38, -.45, .42, .95, .97), (.38, -.45, .42, .95, .93), (0, -.35, .45, 1, 1)):
        disc(a, x + dx * r, y + dy * r, w * r, h * r, c * k, 1.04, .93)
    disc(a, x, y + r * .42, r * .62, r * .34, tint, 1.05, .92)
    disc(a, x, y + r * .72, max(1, r * .25), max(1, r * .2), LEAF_D)


def note(a, x, y, s, c):
    """음표 두 개"""
    for dx in (0, 14):
        disc(a, x + dx * s, y + (0 if dx else 3 * s), 4.5 * s, 3.5 * s, c)
        rect(a, int(x + (dx + 2.5) * s), int(y - 18 * s), max(1, int(2 * s)), int(18 * s + (0 if dx else 3 * s)), c)
    for k in range(int(5 * s)):
        line(a, int(x + 2.5 * s), int(y - 18 * s + k), int(x + 18 * s), int(y - 21 * s + k), c)


def festival(c):
    plum, gold = H('#8e2f66'), H('#ffd76a')
    a = c('santa')                                                   # 노래하는 학생
    person(a, INK, H('#fff3f8'), plum, True, True, long=True, ribbon=gold)
    magnolia(a, 28, 9, 4)
    rect(a, 4, 5, 3, 9, INK)
    disc(a, 5, 4, 3, 3, H('#b8bcc4'))
    a = c('snowman')                                                 # 응원봉을 든 학생
    person(a, H('#5a3826'), H('#f48ab4'), H('#34336e'), False, True, long=False)
    for x, k in ((5, gold), (34, H('#8ae0f0'))):
        rect(a, x, 8, 2, 7, WHITE)
        disc(a, x + .5, 4, 3.5, 4, k)
    a = c('gifts')                                                   # 목련 꽃다발
    for x in (10, 24, 38):
        line(a, 24, 31, x, 18, LEAF_D, 2)
        disc(a, x, 25, 5, 3, LEAF)
    for x, y, r in ((10, 17, 8), (38, 17, 8), (24, 14, 10)):
        magnolia(a, x, y, r)
    a = c('cane')                                                    # 세워 둔 마이크
    rect(a, 11, 12, 2, 25, H('#8a8f9a'))
    rect(a, 5, 36, 14, 3, IRON)
    rect(a, 10, 8, 4, 8, INK)
    disc(a, 12, 6, 5, 5, H('#b8bcc4'))
    rect(a, 8, 6, 8, 1, IRON)
    a = c('lamp')                                                    # 조명대
    lamp_pole(a, H('#4c4a60'), H('#6a6880'))
    rect(a, 4, 12, 17, 3, H('#6a6880'))
    for x, k in ((1, gold), (15, H('#f48ab4'))):
        rect(a, x, 14, 8, 8, IRON)
        disc(a, x + 4, 22, 4, 3, k)
    a = c('deer')                                                    # 스피커
    for y, h, r in ((4, 16, 5), (20, 30, 10)):
        rect(a, 10, y, 28, h, H('#34323f'))
        rect(a, 10, y, 28, 1, H('#6a6880'))
        rect(a, 35, y, 3, h, H('#22202b'))
        disc(a, 24, y + h / 2, r, r, H('#77758a'))
        disc(a, 24, y + h / 2, r * .55, r * .55, H('#22202b'))
    note(a, 4, 12, .45, H('#f48ab4'))
    banner(c('sleigh'), '목련제', plum, H('#fff0c4'), 20)
    a = c('tree')                                                    # 목련 화분
    for s, top in ((-13, 22), (0, 12), (13, 24)):
        line(a, 22, 50, 22 + s, top, WOOD, 2)
    for x, y, r in ((9, 22, 8), (35, 24, 8), (22, 12, 9), (15, 37, 6), (30, 38, 6)):
        magnolia(a, x, y, r)
    pot(a, 12, 48, 20, 14, plum, gold)
    note(c('bells'), 11, 25, 1, gold)


# ---------- 큰 장식 ----------
def hang_lanterns(a):
    for x in (36, 108):
        line(a, x, 100, x, 120, WOOD)
        cheongsa(a, x, 122, 1.1)


def bigs():
    out = {}
    a = np.zeros((200, 144, 4))                                      # 삼일절: 국기 게양대와 무궁화
    rect(a, 18, 8, 5, 178, H('#d4d8dc'))
    rect(a, 21, 8, 2, 178, H('#9aa2aa'))
    disc(a, 20, 6, 5, 5, GOLD)
    taegeukgi(a, 23, 18, 117, 4, .4)
    rect(a, 2, 190, 140, 7, H('#aaa398'))
    rect(a, 6, 182, 132, 9, H('#c8c2b8'))
    foliage(a, 84, 164, 54, 22, LEAVES, 3, 60)
    for k in range(13):
        flower(a, 34 + k * 8, 160 + (k * 7) % 17, WHITE if k % 3 == 0 else PINK, ROSE, 6)
    out['samil'] = a

    a = big_tree([LEAF_D * .85] + LEAVES, 8)                         # 광복절: 무궁화나무와 태극기
    for k, (x, y) in enumerate(on_tree(5, 22)):
        flower(a, x, y, PINK if k % 4 else WHITE, ROSE, 7.5)
    disc(a, 72, 196, 34, 3, LEAF_D)
    for x in (14, 90):
        line(a, x, 136, x, 195, WOOD, 2)
        taegeukgi(a, x + 1, 138, 39, 1)
    out['liberation'] = a

    a = big_tree([H('#e88aa4'), H('#f4aabf'), H('#ffd0dc'), H('#fff0f4')], 12, H('#5c3c2c'))      # 설날: 매화와 복주머니
    for k, (x, y) in enumerate(on_tree(7, 13, 50, 40, 86)):
        line(a, x, y - 16, x, y - 6, GOLD)
        lucky(a, x, y, 8, [H('#d23a3a'), H('#2f62b4'), H('#3f9a5c')][k % 3])
    hang_lanterns(a)
    disc(a, 72, 196, 34, 3, H('#e8e4e0'))
    out['seollal'] = a

    a = big_tree([H('#9a4a24'), H('#c8682c'), H('#e08a34'), H('#f0b04c')], 21)                  # 추석: 감나무
    for x, y in on_tree(9, 24):
        disc(a, x, y, 6, 5.4, H('#ff7a1e'), 1.15, .82)
        rect(a, x - 2, y - 6, 5, 2, LEAF_D)
        px(a, x, y - 7, WOOD)
    hang_lanterns(a)
    disc(a, 72, 196, 36, 3, H('#c8923c'))
    out['chuseok'] = a

    a = np.zeros((200, 144, 4))                                      # 여름방학: 야자수와 바닷가
    disc(a, 72, 192, 62, 7, H('#f0d494'))
    for y in range(52, 192):
        x = 62 + int(18 * np.sin((y - 52) / 144 * 1.9 + .2))
        w = 5 + (y - 52) // 36
        rect(a, x - w, y, w * 2, 1, H('#a8743e') * (.8 if y % 8 < 2 else 1))
        rect(a, x + w - 3, y, 3, 1, H('#7c522a'))
    for k in range(9):
        g = -np.pi * (k / 8) * 1.16 + .25
        for q4 in range(240):
            t = q4 / 4
            x, y = 68 + np.cos(g) * t * 1.08, 48 + np.sin(g) * t * .72 + (t / 60) ** 2 * 44
            n = int(11 * (1 - abs(t / 60 - .4)))
            for q in range(-n // 3, n):
                px(a, int(x), int(y + q), H(['#2a7a44', '#3a9a54', '#58b860'][(int(t) // 2 + k) % 3]))
    for x, y in ((60, 56), (70, 61), (77, 54)):
        disc(a, x, y, 6, 6, H('#7a4a28'))
    disc(a, 30, 182, 13, 12, WHITE)                                  # 비치볼
    for y in range(170, 195):
        for x in range(17, 44):
            u, v = x - 30, y - 182
            if (u / 13) ** 2 + (v / 12) ** 2 <= 1 and int((np.arctan2(v, u) + np.pi) / (np.pi / 3)) % 2:
                px(a, x, y, (TR, GOLD, H('#2a8ac0'))[int((np.arctan2(v, u) + np.pi) / (np.pi * 2 / 3 + .01))])
    disc(a, 112, 118, 7, 14, H('#4ab4dc'))                           # 서프보드
    rect(a, 105, 118, 14, 72, H('#4ab4dc'))
    rect(a, 111, 106, 2, 84, WHITE)
    rect(a, 105, 140, 14, 5, GOLD)
    out['summer'] = a

    a = fir(144, 200, 6, 30, 1.0, ornaments=False, topper=False)     # 겨울방학: 눈꽃 트리
    for k, (x, y) in enumerate(((72, 40), (52, 66), (90, 72), (66, 92), (40, 112), (104, 112), (76, 128), (28, 148), (56, 152), (92, 150), (118, 152))):
        ball(a, x, y, *((H('#4a9ae0'), WHITE, H('#2a62a8')) if k % 2 else (H('#e4f4ff'), WHITE, H('#a8cce4'))))
    flower(a, 72, 9, H('#cfeaf8'), WHITE, 8, WHITE)
    out['winter'] = a

    a = np.zeros((200, 144, 4))                                      # 졸업식: 풍선 탑과 학사모
    cols = [H('#7a5ab8'), H('#f06a8a'), GOLD, H('#b48ae0'), WHITE]
    rng = np.random.default_rng(3)
    for y in range(66, 188, 11):
        for j, x in enumerate(range(-2, 3)):
            balloon(a, int(72 + x * (9 + (y - 60) * .065)), y + (j % 2) * 5, cols[int(rng.integers(5))], int(9 + (y - 60) * .02))
    cap(a, 72, 34, 3.2)
    rect(a, 16, 132, 112, 26, H('#5a3f9c'))
    rect(a, 16, 132, 112, 3, GOLD)
    rect(a, 16, 155, 112, 3, GOLD)
    text(a, '졸업을 축하해요', 72, 145, 14, WHITE)
    out['graduation'] = a

    a = big_tree([H('#e88aa8'), H('#f6a8c0'), H('#ffcada'), H('#ffe6ee')], 33)                  # 입학·개학: 벚꽃과 환영 현수막
    for x, y, k in ((14, 100, H('#4ab4dc')), (28, 112, H('#ffcf3c')), (130, 100, H('#4c9a5c')), (116, 112, H('#f0604c'))):
        balloon(a, x, y, k, 9, (30 if x < 72 else 114, 138))
    rect(a, 20, 130, 104, 28, H('#2a8a63'))
    rect(a, 20, 130, 104, 3, H('#ffcf3c'))
    rect(a, 20, 155, 104, 3, H('#ffcf3c'))
    text(a, '반가워요!', 72, 144, 18, WHITE)
    disc(a, 72, 196, 34, 3, PINK)
    out['opening'] = a

    a = big_tree([H('#c9b6c4'), H('#e6d6e0')], 5, H('#6a4a3c'), rx=10, ry=8)                    # 목련제: 목련나무와 현수막
    for s, top in ((-54, 70), (-34, 36), (0, 22), (34, 36), (54, 70)):
        line(a, 72, 122, 72 + s, top, H('#6a4a3c'), 4)
    for k, (x, y) in enumerate(sorted([(x, y) for x, y in on_tree(6, 34, 60, 56, 72)], key=lambda p: p[1])):
        magnolia(a, x, y, 10, *((H('#fffaf4'), PINK) if k % 4 else (H('#f7cadb'), H('#d8749c'))))
    rect(a, 16, 130, 112, 28, H('#8e2f66'))
    rect(a, 16, 130, 112, 3, H('#ffd76a'))
    rect(a, 16, 155, 112, 3, H('#ffd76a'))
    text(a, '목련제', 72, 144, 18, WHITE)
    disc(a, 72, 196, 34, 3, H('#f3dce6'))
    out['festival'] = a
    return out


THEMES = dict(samil=samil, liberation=liberation, seollal=seollal, chuseok=chuseok, summer=summer, winter=winter, graduation=graduation, opening=opening, festival=festival)


def build(assets):
    assets = Path(assets)
    xmas = S.load(assets / 'xmas-decor.png')
    for name, fn in THEMES.items():
        sheet = np.zeros((128, 224, 4))

        def cell(n, sheet=sheet):
            x, y, w, h = DECOR[n]
            return sheet[y:y + h, x:x + w]
        fn(cell, xmas) if name == 'winter' else fn(cell)
        S.save(np.clip(sheet, 0, 1), assets / f'theme-{name}.png')
    for name, a in bigs().items():
        S.save(np.clip(a, 0, 1), assets / f'theme-{name}-big.png')


if __name__ == '__main__':
    build(Path(__file__).resolve().parents[1] / 'components' / 'explore' / 'assets')
    print(len(THEMES), 'themes')
