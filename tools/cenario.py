"""Camadas de parallax (960 de largura, repetiveis na horizontal) e a frente da Mare."""
import math
from px import *

W, H, GROUND = 960, 400, 340

def band_mix(y, stops):
    """stops: lista (y, cor). Retorna (cor_a, cor_b, t)."""
    for (y0, c0), (y1, c1) in zip(stops, stops[1:]):
        if y0 <= y < y1:
            return c0, c1, (y - y0) / (y1 - y0)
    return stops[-1][1], stops[-1][1], 0

def ceu():
    im = Image.new('RGBA', (W, H), hx(MUNDO['ceu_alto']))
    p = im.load()
    stops = [(0, 'ceu_alto'), (110, 'ceu_alto'), (170, 'ceu_medio'), (230, 'ceu_medio'), (290, 'ceu_baixo'), (400, 'ceu_baixo')]
    cols = {k: col(k) for k in ('ceu_alto', 'ceu_medio', 'ceu_baixo', 'sol', 'nuvem')}
    for y in range(H):
        a, b, t = band_mix(y, stops)
        for x in range(W):
            p[x, y] = cols[b] if bayer(x, y) < t else cols[a]
    # sol baixo, com faixas horizontais
    cx, cy, r = 690, 262, 46
    for y in range(cy - r, cy + r + 1):
        for x in range(cx - r, cx + r + 1):
            d = math.hypot(x - cx, y - cy)
            if d <= r:
                if y > cy + 8 and (y - cy) % 9 < (y - cy) // 9 + 1 - 1 + 1 and (y - cy) % 9 in range(0, max(1, (y - cy) // 12)):
                    continue
                p[x, y] = cols['sol']
            elif d <= r + 5 and bayer(x, y) < 0.5 * (1 - (d - r) / 5):
                p[x, y] = cols['nuvem']
    return im

def blob_cloud(im, x0, y0, w, h, seed):
    parts = []
    n = max(3, w // 22)
    for k in range(n):
        cx = x0 + (k + 0.5) * w / n
        ry = h * (0.55 + 0.45 * math.sin((k + 0.5) / n * math.pi)) * (0.8 + 0.3 * hash01(k, seed))
        rx = w / n * 0.9
        parts.append((cx, y0 + h - ry, rx, ry))
    for (cx, cy, rx, ry) in parts:
        for y in range(int(cy - ry), int(y0 + h) + 1):
            for x in range(int(cx - rx), int(cx + rx) + 1):
                if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 or y >= y0 + h - 3 and abs(x - cx) <= rx:
                    xx = x % W
                    shade = y > y0 + h - 4
                    put(im, xx, y, 'nuvem_sombra' if shade else 'nuvem')

def nuvens():
    im = new(W, 180)
    specs = [(40, 40, 150, 22), (300, 90, 220, 26), (560, 30, 120, 18), (760, 110, 260, 30), (880, 55, 110, 16)]
    for k, (x, y, w, h) in enumerate(specs):
        blob_cloud(im, x, y, w, h, k)
    return im

def tower(im, x, base, w, h, body, roof=None, crenel=True, light=None, windows=None):
    rect(im, x, base - h, x + w - 1, base, body)
    if light: rect(im, x, base - h, x, base, light)
    if crenel:
        for k in range(0, w, 6):
            rect(im, x + k, base - h - 4, x + min(k + 2, w - 1), base - h - 1, body)
    if roof:
        for j in range(w // 2 + 3):
            rect(im, x - 2 + j, base - h - 1 - j * 2, x + w + 1 - j, base - h - j * 2, roof)
    if windows:
        for wy in range(base - h + 10, base - 12, 18):
            rect(im, x + w // 2 - 1, wy, x + w // 2, wy + 3, windows)

def muralhas_longe():
    Hh = 200
    im = new(W, Hh)
    # colinas suaves e periodicas
    for x in range(W):
        t = 2 * math.pi * x / W
        hgt = 46 + 14 * math.sin(t * 2 + 0.7) + 8 * math.sin(t * 5 + 1.3) + 4 * math.sin(t * 11)
        for y in range(int(Hh - hgt), Hh):
            put(im, x, y, 'longe_1')
    # cidades muradas pequenas no alto das colinas
    for cx0, nt in ((130, 4), (470, 5), (800, 3)):
        base = Hh - 60
        rect(im, cx0, base - 18, cx0 + nt * 26, base + 20, 'longe_2')
        for k in range(nt + 1):
            th = 30 + int(18 * hash01(k, cx0))
            tower(im, cx0 - 4 + k * 26, base, 9, th, 'longe_2', roof='longe_2' if k % 2 else None)
        for k in range(0, nt * 26, 7):
            rect(im, cx0 + k, base - 22, cx0 + k + 3, base - 19, 'longe_2')
    return im

def muralhas_perto():
    Hh = 240
    im = new(W, Hh)
    base = Hh - 1
    def city(x0, length, seed):
        top = base - 70
        rect(im, x0, top, x0 + length, base, 'muralha')
        rect(im, x0, top, x0 + length, top + 2, 'muralha_luz')
        for k in range(0, length, 12):
            rect(im, x0 + k, top - 7, x0 + k + 6, top - 1, 'muralha')
            rect(im, x0 + k, top - 7, x0 + k + 6, top - 6, 'muralha_luz')
        # fileiras de pedra
        for y in range(top + 10, base, 10):
            for x in range(x0, x0 + length):
                if (x + (y // 10) * 7) % 23 == 0: rect(im, x, y - 9, x, y, 'muralha_sombra')
            line(im, x0, y, x0 + length, y, 'muralha_sombra', 1)
        # torres
        nt = length // 90 + 1
        for k in range(nt + 1):
            tx = x0 - 10 + k * (length // nt)
            th = 100 + int(40 * hash01(k, seed))
            tw = 26
            tower(im, tx, base, tw, th, 'muralha', roof='muralha_sombra' if (k + seed) % 2 else None,
                  light='muralha_luz', windows='janela')
            rect(im, tx + tw - 4, base - th, tx + tw - 1, base, 'muralha_sombra')
        # portao
        gx = x0 + length // 2 - 14
        rect(im, gx, base - 40, gx + 28, base, 'muralha_sombra')
        for j in range(14):
            w = int(math.sqrt(max(0, 14 * 14 - (13 - j) ** 2)))
            rect(im, gx + 14 - w, base - 40 - j // 2 - 6, gx + 14 + w, base - 40 - j // 2 - 6, 'muralha_sombra')
        rect(im, gx + 3, base - 38, gx + 25, base, 'chao_fundo')
        for k in range(gx + 5, gx + 25, 5): line(im, k, base - 38, k, base, 'muralha_sombra', 1)
        # janelinhas acesas no muro
        for k in range(x0 + 20, x0 + length - 20, 37):
            if hash01(k, seed) > 0.4: rect(im, k, top + 24, k + 1, top + 27, 'janela')
    city(20, 360, 1)
    city(560, 300, 2)
    # ruinas entre as cidades
    for k, (x, h) in enumerate([(430, 26), (452, 40), (470, 18), (900, 30), (925, 16)]):
        rect(im, x, base - h, x + 12, base, 'muralha_sombra')
        rect(im, x, base - h, x + 12, base - h, 'muralha')
    return im

def chao_tile():
    w, h = 64, 60
    im = new(w, h)
    for y in range(h):
        for x in range(w):
            c = 'chao' if y < 22 else ('chao_sombra' if y < 44 else 'chao_fundo')
            if 20 <= y < 24 and bayer(x, y) < (y - 20) / 4: c = 'chao_sombra'
            if 42 <= y < 46 and bayer(x, y) < (y - 42) / 4: c = 'chao_fundo'
            put(im, x, y, c)
    # borda da pista
    rect(im, 0, 0, w - 1, 1, 'chao_luz')
    rect(im, 0, 2, w - 1, 2, 'chao_sombra')
    # paralelepipedos
    for row in range(3):
        y0 = 4 + row * 6
        off = (row % 2) * 8
        for k in range(-1, 5):
            x0 = k * 16 + off
            for yy in range(y0, y0 + 5):
                for xx in range(x0, x0 + 15):
                    if yy == y0 + 4 or xx == x0 + 14: put(im, xx % w, yy, 'chao_sombra')
                    elif yy == y0: put(im, xx % w, yy, 'chao_luz')
    # pedrinhas
    for k in range(10):
        x = int(hash01(k, 1) * w); y = 26 + int(hash01(k, 2) * 28)
        put(im, x, y, 'chao' if y < 44 else 'chao_sombra'); put(im, (x + 1) % w, y, 'chao' if y < 44 else 'chao_sombra')
    return im

def mare_frente(f, n=4):
    w = 256
    im = new(w, H)
    ph = f * 2 * math.pi / n
    for y in range(H):
        e = 120 + 22 * math.sin(y * 0.035 + ph) + 10 * math.sin(y * 0.11 - ph * 2) + 6 * math.sin(y * 0.23 + ph)
        for x in range(w):
            d = x - e
            if d < 0:
                c = 'mare'
                if d > -10 and bayer(x, y) < (d + 10) / 10 * 0.5: c = 'mare_clara'
                put(im, x, y, c)
            elif d < 26:
                t = d / 26
                if bayer(x + f, y) > t * 0.9 + 0.1: put(im, x, y, 'mare_clara' if t > 0.35 else 'mare')
                elif t < 0.6 and checker(x, y): put(im, x, y, 'mare_clara')
            elif d < 60:
                t = (d - 26) / 34
                if checker(x, y) and hash01(x // 3, (y + f * 5) // 3, 11) > 0.55 + t * 0.45: put(im, x, y, 'mare_clara')
    # tentaculos de nevoa
    for k in range(7):
        yy = 30 + k * 52 + int(10 * math.sin(ph + k))
        ln = 50 + int(30 * (0.5 + 0.5 * math.sin(ph + k * 1.7)))
        for i in range(ln):
            x = 130 + i; y = yy + 4 * math.sin(i * 0.12 + ph + k)
            t = i / ln
            wdt = int(5 * (1 - t)) + 1
            for j in range(wdt):
                if bayer(int(x), int(y + j)) > t * 0.8: put(im, x, y + j, 'mare')
    # olhos na nevoa
    for k, (ex, ey) in enumerate([(70, 80), (40, 190), (95, 270), (55, 350)]):
        if (f + k) % 4 != 3:
            rect(im, ex, ey, ex + 2, ey + 1, 'perigo'); rect(im, ex + 7, ey, ex + 9, ey + 1, 'perigo')
            put(im, ex, ey, 'perigo_luz'); put(im, ex + 7, ey, 'perigo_luz')
    return im

def mare_frames():
    return [mare_frente(f) for f in range(4)]

CEN = {
    'cenario/cenario_ceu': (lambda: [ceu()], 0, 0.0, 'fundo fixo'),
    'cenario/cenario_nuvens': (lambda: [nuvens()], 0, 0.05, 'topo em y=20'),
    'cenario/cenario_muralhas_longe': (lambda: [muralhas_longe()], 0, 0.15, 'base em y=340'),
    'cenario/cenario_muralhas_perto': (lambda: [muralhas_perto()], 0, 0.35, 'base em y=340'),
    'cenario/cenario_chao': (lambda: [chao_tile()], 0, 1.0, 'tile 64x60, topo em y=340'),
    'cenario/cenario_mare': (mare_frames, 6, None, 'presa a borda esquerda, x controlado pelo jogo'),
}
