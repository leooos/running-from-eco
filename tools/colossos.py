"""Os 7 colossos da Mare. Corpo sem contorno (so garras, presas, correntes e ponto fraco).
Cada colosso: parado (4 quadros), aviso (3 quadros) e dano (2 quadros)."""
import math
from px import *

MC = col('mare_clara'); ML = col('mare_luz'); MD = col('mare')

def body_shade(im, base='mare_clara', light='mare_luz', dark='mare', scales=True, seed=0):
    """Aplica luz no topo, sombra embaixo e textura de escamas nos pixels da cor base."""
    b = col(base); l = col(light); d = col(dark)
    src = im.copy(); sp = src.load(); p = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            if sp[x, y] != b: continue
            up = sp[x, y - 1][3] if y > 0 else 0
            up2 = sp[x, y - 2][3] if y > 1 else 0
            dn = sp[x, y + 1][3] if y < h - 1 else 255
            dn2 = sp[x, y + 3][3] if y < h - 3 else 255
            lf = sp[x - 1, y][3] if x > 0 else 0
            if up == 0 or (up2 == 0 and checker(x, y)):
                p[x, y] = l; continue
            if dn == 0 or (dn2 == 0 and checker(x, y)):
                p[x, y] = d; continue
            if scales:
                row = y // 7; off = (row % 2) * 5
                u = (x + off) % 10; v = y % 7
                if (v == 5 and 3 <= u <= 6) or (v == 4 and u in (2, 7)):
                    p[x, y] = d
                elif v == 1 and 4 <= u <= 5 and hash01(x // 10, row, seed) > 0.5:
                    p[x, y] = l
    # volume: escurece a metade de baixo com pontilhado
    import numpy as np
    a = np.array(src)[:, :, :3]; m = (a == np.array(b[:3])).all(axis=2)
    ys = np.where(m.any(axis=1))[0]
    if len(ys):
        top, bot = ys[0], ys[-1]
        for y in range(top, bot + 1):
            t = (y - top) / max(1, bot - top)
            if t < 0.62: continue
            for x in range(w):
                if m[y, x] and p[x, y] == b and bayer(x, y) < (t - 0.62) / 0.38 * 0.7:
                    p[x, y] = d

def dither_out(im, amount, seed=0):
    """Remove pixels por pontilhado (translucidez sem alpha)."""
    out = im.copy(); p = out.load()
    for y in range(im.height):
        for x in range(im.width):
            if p[x, y][3] and bayer(x + seed, y) < amount: p[x, y] = T
    return out

def weak(im, cx, cy, r, glow=0):
    lay = new(im.width, im.height)
    disc(lay, cx, cy, r, 'perigo')
    disc(lay, cx - r * 0.25, cy - r * 0.25, max(1, r * 0.45), 'perigo_luz')
    put(lay, cx - r * 0.35, cy - r * 0.4, 'W')
    comp(im, outline(lay))
    if glow:
        for y in range(int(cy - r - 6), int(cy + r + 7)):
            for x in range(int(cx - r - 6), int(cx + r + 7)):
                d = math.hypot(x - cx, y - cy)
                if r + 2 <= d <= r + 2 + glow * 1.5 and checker(x, y) and not opaque(lay, x, y):
                    put(im, x, y, 'perigo')

def spike(im, base, tip, w, c='muralha_luz'):
    lay = new(im.width, im.height)
    bx, by = base; tx, ty = tip
    dx, dy = tx - bx, ty - by; n = math.hypot(dx, dy) or 1
    nx, ny = -dy / n, dx / n
    poly(lay, [(bx + nx * w, by + ny * w), (tx, ty), (bx - nx * w, by - ny * w)], c)
    line(lay, bx + nx * (w - 1), by + ny * (w - 1), tx, ty, 'muralha', 1)
    comp(im, outline(lay))

def flash(im):
    return fill_all(im, 'W')

def crack(im, pts):
    for a, b in zip(pts, pts[1:]):
        line(im, a[0], a[1], b[0], b[1], 'O', 1)

def build(drawfn, w, h, recoil=4, crack_pts=None):
    parado = [drawfn('parado', f) for f in range(4)]
    aviso = [drawfn('aviso', f) for f in range(3)]
    d1 = drawfn('dano', 0)
    d0 = flash(d1)
    d1b = new(w, h); comp(d1b, d1, recoil, 0)
    if crack_pts:
        crack(d1b, [(x + recoil, y) for (x, y) in crack_pts])
    return {'parado': parado, 'aviso': aviso, 'dano': [d0, d1b]}

# ================= 1. O Emparedado (192x160) =================
def emparedado(state, f):
    W_, H_ = 192, 160
    im = new(W_, H_)
    b = [0, 1, 2, 1][f] if state == 'parado' else 1
    up = [6, 10, 12][f] if state == 'aviso' else 0
    # massa do corpo
    body = new(W_, H_)
    ellipse(body, 18, 40 + b, 174, 200, 'mare_clara')
    # torres e ameias engolidas
    tw = [(26, 18, 70), (44, 16, 92), (62, 20, 112), (84, 22, 128), (106, 20, 120), (126, 18, 100), (146, 16, 82), (160, 14, 66)]
    for (x, w, hgt) in tw:
        top = H_ - hgt - 10 + b
        rect(body, x, top, x + w, H_ - 30, 'mare_clara')
        for k in range(0, w, 6):
            rect(body, x + k, top - 4, x + k + 2, top - 1, 'mare_clara')
    body_shade(body, scales=False)
    # blocos de pedra cinza nas torres
    p = body.load()
    for (x, w, hgt) in tw:
        top = H_ - hgt - 10 + b
        for yy in range(top, top + 26):
            for xx in range(x, x + w + 1):
                if p[xx, yy][3] == 0: continue
                c = 'muralha_sombra'
                if (yy - top) % 7 == 0 or (xx + ((yy - top) // 7) * 4) % 9 == 0: c = 'mare'
                elif (yy - top) % 7 == 1: c = 'muralha'
                if yy > top + 18 and bayer(xx, yy) < (yy - top - 18) / 8: continue
                put(body, xx, yy, c)
    comp(im, body)
    # olhos na torre central
    rect(im, 89, H_ - 128 - 10 + b + 10, 92, H_ - 128 + 3 + b, 'perigo')
    rect(im, 98, H_ - 128 - 10 + b + 10, 101, H_ - 128 + 3 + b, 'perigo')
    # punhos de pedra no chao
    for fx in (6, 150):
        fist = new(W_, H_)
        ellipse(fist, fx, 124 + (0 if state != 'aviso' else -2), fx + 38, 160, 'mare_clara')
        body_shade(fist)
        for k in range(4):
            spike(fist, (fx + 6 + k * 9, 132), (fx + 2 + k * 9 + (0 if fx < 100 else 6), 122), 3)
        comp(im, fist)
    # nucleo atras do escudo
    weak(im, 96, 108 + b - up // 2, 9, glow=(f + 1) if state == 'aviso' else 0)
    # escudo de blocos da muralha
    sh = new(W_, H_)
    sx0, sy0 = 66, 74 + b - up
    poly(sh, [(sx0, sy0 + 8), (sx0 + 30, sy0), (sx0 + 60, sy0 + 8), (sx0 + 60, sy0 + 56), (sx0 + 30, sy0 + 66), (sx0, sy0 + 56)], 'muralha')
    sp = sh.load()
    for yy in range(H_):
        for xx in range(W_):
            if sp[xx, yy][3] == 0: continue
            r = (yy - sy0) // 8
            if (yy - sy0) % 8 == 0 or (xx + r * 6) % 12 == 0: put(sh, xx, yy, 'muralha_sombra')
            elif (yy - sy0) % 8 == 1: put(sh, xx, yy, 'muralha_luz')
    # fresta que mostra o nucleo
    for yy in range(sy0 + 26, sy0 + 42):
        w = 3 - abs(yy - (sy0 + 34)) // 3
        for xx in range(96 - w, 96 + w + 1): put(sh, xx, yy, T)
    sh = outline(sh)
    if state == 'aviso':
        for yy in range(H_):
            for xx in range(W_):
                if sh.getpixel((xx, yy)) == col('O') and (xx + yy + f) % 3 == 0:
                    put(sh, xx, yy, 'perigo')
    comp(im, sh)
    if state == 'aviso':
        weak(im, 96, sy0 + 34, 4, 0)
    return im

# ================= 2. Arrastao (384x80) =================
def arrastao(state, f):
    W_, H_ = 384, 80
    im = new(W_, H_)
    ph = f * math.pi / 2
    segs = []
    for k in range(14):
        x = 12 + k * 23
        y = 44 + 6 * math.sin(k * 0.7 - ph)
        segs.append((x, y))
    # correntes arrastadas
    for k in (2, 5, 8):
        x0, y0 = segs[k]
        for j in range(9):
            cx = x0 - j * 5 - 4; cy = y0 + 8 + j * 2.5 + math.sin(ph + j) * 1
            lay = new(W_, H_)
            if j % 2 == 0: rect(lay, cx - 2, cy - 1, cx + 2, cy + 1, 'muralha')
            else: rect(lay, cx - 1, cy - 2, cx + 1, cy + 2, 'muralha_sombra')
            comp(im, outline(lay))
    body = new(W_, H_)
    lit = []
    if state == 'aviso':
        lit = range(0, 5 + f * 4)
    for k, (x, y) in enumerate(segs):
        # patas
        for side in (0, 1):
            a = math.sin(ph + k * 1.3 + side * math.pi) * 4
            line(body, x - 4 + side * 6, y + 6, x - 7 + side * 6 + a, y + 18, 'mare', 2)
        ellipse(body, x - 13, y - 12, x + 13, y + 11, 'mare_clara')
    for k, (x, y) in enumerate(segs):
        line(body, x - 12, y - 6, x - 12, y + 6, 'mare', 1)
    body_shade(body, scales=False)
    p = body.load()
    for k, (x, y) in enumerate(segs):
        for xx in range(int(x - 12), int(x + 12)):
            for yy in range(int(y - 12), int(y + 12)):
                if 0 <= xx < W_ and 0 <= yy < H_ and p[xx, yy][3] and (xx - int(x)) % 6 == 0 and yy > y - 6:
                    p[xx, yy] = MD
    comp(im, body)
    for k, (x, y) in enumerate(segs):
        if k % 2 == 1:
            spike(im, (x, y - 10), (x - 6, y - 22), 2)
        if k in lit:
            for xx in range(int(x - 8), int(x + 8)):
                put(im, xx, y - 11, 'perigo')
                if checker(xx, int(y - 12)): put(im, xx, y - 12, 'perigo_luz')
    # cabeca
    hx_, hy_ = 344, 40 + 4 * math.sin(-ph)
    head = new(W_, H_)
    ellipse(head, hx_ - 18, hy_ - 16, hx_ + 18, hy_ + 14, 'mare_clara')
    body_shade(head, scales=False)
    comp(im, head)
    put(im, hx_ + 8, hy_ - 6, 'perigo'); put(im, hx_ + 9, hy_ - 6, 'perigo')
    # mandibulas
    spike(im, (hx_ + 12, hy_ + 6), (hx_ + 24, hy_ + 14), 3)
    spike(im, (hx_ + 8, hy_ + 10), (hx_ + 16, hy_ + 22), 3)
    # haste e lanterna de mensageiro (mesmo desenho da lanterna da Rin, ampliado)
    sway = [0, 1, 0, -1][f % 4] if state != 'aviso' else 2
    line(im, hx_ + 6, hy_ - 14, hx_ + 18, hy_ - 26, 'mare', 2)
    line(im, hx_ + 18, hy_ - 26, hx_ + 26 + sway, hy_ - 24, 'mare', 2)
    lx, ly = hx_ + 21 + sway, hy_ - 22
    lan = new(W_, H_)
    rect(lan, lx, ly, lx + 10, ly + 14, 'B')
    rect(lan, lx, ly, lx + 10, ly + 1, 'A'); rect(lan, lx, ly + 13, lx + 10, ly + 14, 'A')
    rect(lan, lx + 2, ly + 3, lx + 8, ly + 11, 'perigo')
    rect(lan, lx + 4, ly + 5, lx + 6, ly + 8, 'perigo_luz' if state != 'aviso' else 'W')
    line(lan, lx + 5, ly + 3, lx + 5, ly + 11, 'A', 1)
    comp(im, outline(lan))
    if state == 'aviso':
        for yy in range(int(ly - 4), int(ly + 19)):
            for xx in range(int(lx - 4), int(lx + 15)):
                if not opaque(im, xx, yy) and checker(xx, yy) and f >= 1: put(im, xx, yy, 'perigo')
    return im

# ================= 3. Rasga-Chao (192x112) =================
def rasgachao(state, f):
    W_, H_ = 192, 112
    im = new(W_, H_)
    b = [0, 1, 2, 1][f] if state == 'parado' else 0
    mo = [4, 8, 12][f] if state == 'aviso' else 0
    # rachadura de aviso correndo pelo chao (para a esquerda, em direcao a Rin)
    if state == 'aviso':
        L = 30 + f * 20
        x = 40; y = 109
        k = 0
        while x > 40 - L and x > 0:
            nx = x - 3; ny = 108 + (k % 3)
            line(im, x, y, nx, ny, 'perigo', 1); put(im, nx, ny + 1, 'perigo_escuro')
            x, y = nx, ny; k += 1
    body = new(W_, H_)
    for y in range(H_):
        for x in range(W_):
            if ((x - 104) / 82) ** 2 + ((y - 118 - b) / (92 - b)) ** 2 <= 1: put(body, x, y, 'mare_clara')
    body_shade(body, seed=3)
    comp(im, body)
    # boca/fenda na frente
    mx, my = 62, 70
    mouth = new(W_, H_)
    ellipse(mouth, mx - 26, my - 18 - mo // 2, mx + 30, my + 22 + mo // 2, 'mare')
    comp(im, mouth)
    for y in range(H_):
        for x in range(W_):
            if mouth.getpixel((x, y))[3] and checker(x, y) and ((x - mx) ** 2 / 26 ** 2 + (y - my) ** 2 / 18 ** 2) > 0.7:
                put(im, x, y, 'O')
    # coracao com a ultima agua
    hc = new(W_, H_)
    cx, cy = mx + 2, my + 4
    disc(hc, cx - 4, cy - 2, 4, 'perigo'); disc(hc, cx + 4, cy - 2, 4, 'perigo')
    poly(hc, [(cx - 8, cy - 1), (cx + 8, cy - 1), (cx, cy + 9)], 'perigo')
    put(hc, cx - 5, cy - 4, 'perigo_luz'); put(hc, cx - 4, cy - 4, 'perigo_luz'); put(hc, cx - 5, cy - 3, 'perigo_luz')
    put(hc, cx + 3, cy - 4, '#8FD4FF'); put(hc, cx + 2, cy - 3, '#8FD4FF')  # reflexo umido
    comp(im, outline(hc))
    if state == 'aviso' or (state == 'parado' and f == 2):
        weak(im, -50, -50, 1)
        for y in range(cy - 14, cy + 16):
            for x in range(cx - 14, cx + 16):
                d = math.hypot(x - cx, y - cy)
                if 11 <= d <= 12.5 and checker(x, y): put(im, x, y, 'perigo')
    # presas de cima e de baixo
    for k in range(6):
        x = mx - 20 + k * 9
        spike(im, (x, my - 16 - mo // 2), (x + 2, my - 4 - mo // 2 + (k % 2) * 3), 3)
        spike(im, (x + 3, my + 20 + mo // 2), (x + 1, my + 9 + mo // 2 - (k % 2) * 3), 3)
    # garras enormes no chao
    for k, (x0, ang) in enumerate([(10, -30), (24, -45), (150, 30), (166, 45), (180, 60)]):
        a = math.radians(ang)
        tip = (x0 + math.sin(a) * 26, 108 - math.cos(a) * 26)
        spike(im, (x0, 110), tip, 5)
    return im

# ================= 4. Espectro Velado (112x192) =================
def espectro(state, f):
    W_, H_ = 112, 192
    im = new(W_, H_)
    ph = f * math.pi / 2
    body = new(W_, H_)
    for y in range(8, H_):
        t = (y - 8) / (H_ - 8)
        half = 10 + 38 * min(1, t * 1.6) + 4 * math.sin(y * 0.08 + ph) * t
        cx = 56 + 3 * math.sin(y * 0.05 + ph) * t
        for x in range(int(cx - half), int(cx + half) + 1):
            hem = H_ - 16 + 8 * math.sin(x * 0.4 + ph) + 4 * math.sin(x * 0.17 - ph)
            if y < hem: put(body, x, y, 'mare_clara')
    # capuz
    ellipse(body, 38, 4, 74, 46, 'mare_clara')
    body_shade(body, scales=False)
    # dobras do veu
    p = body.load()
    for x in range(W_):
        for y in range(40, H_):
            if p[x, y][3] and (x + int(4 * math.sin(y * 0.05 + ph))) % 9 == 0: p[x, y] = MD
    # translucidez da barra: pontilhado
    for y in range(120, H_):
        for x in range(W_):
            if p[x, y][3] and bayer(x, y) < (y - 120) / 80: p[x, y] = T
    comp(im, body)
    # armadura de vidro trincado
    glass = new(W_, H_)
    poly(glass, [(36, 56), (56, 50), (76, 56), (72, 92), (56, 100), (40, 92)], 'mare_luz')
    poly(glass, [(24, 54), (36, 50), (38, 66), (26, 70)], 'mare_luz')
    poly(glass, [(76, 50), (88, 54), (86, 70), (74, 66)], 'mare_luz')
    gl = outline(glass)
    crack(gl, [(48, 58), (54, 70), (50, 80), (58, 90)])
    crack(gl, [(64, 60), (60, 72)])
    for (x, y) in [(40, 58), (41, 59), (70, 60), (78, 54), (28, 56)]: put(gl, x, y, 'W')
    comp(im, gl)
    # mascara no lugar do rosto (ponto fraco)
    mk = new(W_, H_)
    ellipse(mk, 48, 18, 64, 40, 'muralha_luz')
    rect(mk, 50, 36, 62, 40, 'muralha')
    mk = outline(mk, 'perigo')
    rect(mk, 50, 26, 53, 27, 'perigo'); rect(mk, 59, 26, 62, 27, 'perigo')
    put(mk, 56, 33, 'O'); put(mk, 56, 34, 'O')
    comp(im, outline(mk))
    if state == 'aviso':
        im = dither_out(im, [0.4, 0.65, 0.85][f], seed=f)
        # so o pontilhado fraco e os olhos ficam
        rect(im, 50, 26, 53, 27, 'perigo'); rect(im, 59, 26, 62, 27, 'perigo')
    return im

# ================= 5. Tecela de Agulhas (224x160) =================
def tecela(state, f):
    W_, H_ = 224, 160
    im = new(W_, H_)
    b = [0, 1, 2, 1][f] if state == 'parado' else 0
    spread = [6, 12, 16][f] if state == 'aviso' else 0
    cx = 112
    # fio
    line(im, cx, 0, cx, 20 + b, 'muralha_luz', 1)
    # patas (4 de cada lado)
    legs = new(W_, H_)
    joints = []
    for side in (-1, 1):
        for k in range(4):
            a0 = math.radians(-60 + k * 30 - spread * 0.8)
            sx, sy = cx + side * 18, 74 + b + k * 3
            kx = sx + side * (34 + k * 2) * math.cos(a0) * 1.0
            ky = sy + (34 + k * 2) * math.sin(a0) - 10
            ex = kx + side * (26 + spread)
            ey = ky + 46 - k * 4 + (2 if (f + k) % 2 and state == 'parado' else 0)
            line(legs, sx, sy, kx, ky, 'mare_clara', 3)
            line(legs, kx, ky, ex, ey, 'mare_clara', 2)
            joints.append((kx, ky, ex, ey, side, k))
    body_shade(legs, scales=False)
    comp(im, legs)
    for (kx, ky, ex, ey, side, k) in joints:
        spike(im, (ex, ey - 4), (ex + side * 1, ey + 5), 1)
        put(im, kx, ky, 'mare_luz')
    # abdomen e corpo
    body = new(W_, H_)
    ellipse(body, cx - 40, 14 + b, cx + 40, 70 + b, 'mare_clara')
    ellipse(body, cx - 24, 62 + b, cx + 24, 98 + b, 'mare_clara')
    body_shade(body, seed=5)
    pb = body.load()
    for y in range(20 + b, 66 + b):
        for x in range(cx - 38, cx + 39):
            if pb[x, y][3] and (y - b) % 11 in (0, 1) and abs(x - cx) < 32: pb[x, y] = MD
    comp(im, body)
    # cacho de olhos (ponto fraco)
    eyes_ = [(cx, 82), (cx - 7, 79), (cx + 7, 79), (cx - 5, 87), (cx + 5, 87), (cx, 75)]
    for (x, y) in eyes_:
        weak(im, x, y + b, 3 if (x, y) != (cx, 82) else 4, glow=0)
    if state == 'aviso':
        weak(im, cx, 82, 4, glow=f + 1)
    # agulhas que faiscam (amarelo eletrico do Raio)
    for side in (-1, 1):
        for k in range(3):
            x0 = cx + side * (16 + k * 6); y0 = 98 + b + k * 2
            x1 = x0 + side * (8 + k * 4 + spread // 2); y1 = y0 + 18 + k * 3
            ndl = new(W_, H_)
            line(ndl, x0, y0, x1, y1, '#FFF36B', 2)
            put(ndl, x1, y1, 'W')
            comp(im, outline(ndl, '#5A4BFF'))
            if state == 'aviso' or (f + k) % 3 == 0:
                for s in range(3):
                    put(im, x1 + side * (2 + s), y1 + (s - 1) * 2, '#FFF36B' if s != 1 else 'W')
    return im

# ================= 6. O Acorrentado (256x192) =================
def chain(im, a, b):
    ax, ay = a; bx, by = b
    n = int(math.hypot(bx - ax, by - ay) / 5)
    for j in range(n + 1):
        t = j / max(n, 1)
        x = ax + (bx - ax) * t; y = ay + (by - ay) * t
        lay = new(im.width, im.height)
        if j % 2 == 0: rect(lay, x - 2, y - 1, x + 2, y + 1, 'muralha')
        else: rect(lay, x - 1, y - 2, x + 1, y + 2, 'muralha_sombra')
        comp(im, outline(lay))

def padlock(im, x, y, broken=False):
    lay = new(im.width, im.height)
    rect(lay, x - 1, y - 7, x + 7, y - 6, 'muralha')
    rect(lay, x - 1, y - 7, x, y - 1, 'muralha'); rect(lay, x + 6, y - 7, x + 7, y - 1, 'muralha')
    rect(lay, x - 3, y - 2, x + 9, y + 8, 'perigo')
    rect(lay, x - 3, y - 2, x + 9, y - 1, 'perigo_luz')
    rect(lay, x + 2, y + 2, x + 4, y + 4, 'O'); put(lay, x + 3, y + 5, 'O')
    if broken:
        rect(lay, x + 6, y - 7, x + 7, y - 4, T)
        line(lay, x - 1, y + 1, x + 9, y + 6, 'O', 1)
    comp(im, outline(lay))

def acorrentado(state, f, broken=0):
    W_, H_ = 256, 192
    im = new(W_, H_)
    b = [0, 1, 2, 1][f] if state == 'parado' else 1
    shake = [0, 2, -2][f] if state == 'aviso' else 0
    body = new(W_, H_)
    ellipse(body, 40, 40 + b, 216, 220, 'mare_clara')            # tronco de montanha
    ellipse(body, 104, 14 + b, 150, 58 + b, 'mare_clara')         # cabeca baixa
    # bracos ate o chao
    line(body, 60, 70 + b, 22, 150, 'mare_clara', 22)
    if state == 'aviso':
        line(body, 196, 70 + b, 226 + shake, 30, 'mare_clara', 22)
        ellipse(body, 208 + shake, 2, 248 + shake, 36, 'mare_clara')
    else:
        line(body, 196, 70 + b, 234, 150, 'mare_clara', 22)
        ellipse(body, 214, 150, 254, 191, 'mare_clara')
    ellipse(body, 2, 150, 42, 191, 'mare_clara')
    body_shade(body, seed=6)
    comp(im, body)
    # olhos apagados
    rect(im, 116, 36 + b, 121, 37 + b, 'O'); rect(im, 132, 36 + b, 137, 37 + b, 'O')
    # 8 correntes presas no chao, cada uma com um cadeado
    locks = [(70, 96), (100, 80), (150, 82), (182, 98), (60, 140), (110, 124), (150, 130), (196, 142)]
    anchors = [(0, 191), (40, 191), (210, 191), (255, 191), (0, 120), (80, 191), (180, 191), (255, 120)]
    for (lx, ly), (ax, ay) in zip(locks, anchors):
        chain(im, (ax, ay), (lx + 3, ly + b))
    for k, (lx, ly) in enumerate(locks):
        padlock(im, lx, ly + b, broken=(k < broken))
        if state == 'aviso' and k == 3 + f % 2:
            pass
    # garras dos punhos
    for k in range(4):
        spike(im, (8 + k * 9, 186), (6 + k * 9, 194), 3)
    if state == 'aviso':
        for k in range(4):
            spike(im, (214 + shake + k * 9, 10), (212 + shake + k * 9, 0), 3)
        for y in range(0, 44):
            for x in range(200 + shake, 256):
                if not opaque(im, x, y) and (x + y + f) % 4 == 0 and x > 204 + shake: pass
    return im

# ================= 7. O Arremessador (256x192) =================
def pedra_frames():
    out = []
    for f in range(4):
        im = new(24, 24)
        pts = [(4, 8), (9, 3), (17, 4), (21, 11), (18, 19), (9, 21), (3, 15)]
        a = f * math.pi / 2
        rp = [((x - 12) * math.cos(a) - (y - 12) * math.sin(a) + 12, (x - 12) * math.sin(a) + (y - 12) * math.cos(a) + 12) for x, y in pts]
        poly(im, rp, 'muralha_sombra')
        p = im.load()
        for y in range(24):
            for x in range(24):
                if p[x, y][3]:
                    if not opaque(im, x, y - 1) or not opaque(im, x - 1, y): p[x, y] = col('muralha')
                    elif (x + y * 2 + f) % 9 == 0: p[x, y] = col('mare')
        # tijolo de Aureana com resto de nevoa
        line(im, rp[1][0] + 1, rp[1][1] + 4, rp[3][0] - 3, rp[3][1], 'mare', 1)
        out.append(outline(im))
    return out

def arremessador(state, f):
    W_, H_ = 256, 192
    im = new(W_, H_)
    b = [0, 1, 2, 1][f] if state == 'parado' else 0
    back = [8, 16, 22][f] if state == 'aviso' else 0
    body = new(W_, H_)
    ellipse(body, 60, 34 + b, 200, 150 + b, 'mare_clara')    # ombros enormes e tronco
    ellipse(body, 96, 100 + b, 186, 176, 'mare_clara')       # barriga
    ellipse(body, 160, 46 + b, 204, 86 + b, 'mare_clara')    # cabeca baixa, olhando para a direita
    # pernas curtas
    line(body, 110, 160, 96, 186, 'mare_clara', 20)
    line(body, 170, 160, 182, 186, 'mare_clara', 20)
    # bracos longos ate o chao (ou puxados para tras no aviso)
    if state == 'aviso':
        line(body, 90, 60 + b, 44 - back, 30, 'mare_clara', 18)
        line(body, 44 - back, 30, 30 - back, 8, 'mare_clara', 16)
        line(body, 190, 70, 230, 110 - back, 'mare_clara', 16)
    else:
        line(body, 84, 64 + b, 42, 120, 'mare_clara', 20)
        line(body, 42, 120, 52, 176, 'mare_clara', 18)
        line(body, 192, 70 + b, 226, 126, 'mare_clara', 18)
        line(body, 226, 126, 220, 180, 'mare_clara', 16)
    body_shade(body, seed=7)
    comp(im, body)
    # olhos
    rect(im, 190, 60 + b, 194, 61 + b, 'perigo'); rect(im, 182, 60 + b, 185, 61 + b, 'perigo')
    # nodulos de pedra (escombros de Aureana) nos ombros
    for (x, y) in [(80, 46), (104, 36), (128, 34), (152, 40)]:
        lay = new(W_, H_)
        poly(lay, [(x, y + 8 + b), (x + 5, y + b), (x + 12, y + 2 + b), (x + 14, y + 10 + b), (x + 6, y + 14 + b)], 'muralha_sombra')
        line(lay, x + 5, y + 1 + b, x + 12, y + 3 + b, 'muralha', 1)
        comp(im, outline(lay))
    # garras
    if state != 'aviso':
        for k in range(3):
            spike(im, (46 + k * 6, 180), (42 + k * 6, 190), 3)
            spike(im, (214 + k * 6, 184), (212 + k * 6, 191), 3)
    # fornalha na barriga (a Pedra-Canto apodrecida): ponto fraco
    fx, fy = 142, 132 + b
    op = [0, 0, 0, 0][f] if state == 'parado' else ([3, 6, 9][f] if state == 'aviso' else 2)
    fur = new(W_, H_)
    ellipse(fur, fx - 18, fy - 14 - op // 2, fx + 18, fy + 14 + op // 2, 'muralha_sombra')
    ellipse(fur, fx - 14, fy - 4 - op, fx + 14, fy + 4 + op, 'perigo_escuro' if op == 0 else 'perigo')
    if op:
        ellipse(fur, fx - 8, fy - 2 - op // 2, fx + 8, fy + 2 + op // 2, 'perigo_luz')
        put(fur, fx - 3, fy - 1, 'W')
    for k in range(-2, 3):
        line(fur, fx + k * 6, fy - 4 - op, fx + k * 6, fy + 4 + op, 'O', 1)
    comp(im, outline(fur))
    if state == 'aviso':
        for y in range(fy - 26, fy + 27):
            for x in range(fx - 28, fx + 29):
                d = ((x - fx) / 26) ** 2 + ((y - fy) / 22) ** 2
                if 0.75 < d < 1.0 and checker(x, y) and not opaque(fur, x, y): put(im, x, y, 'perigo')
        # pedras prontas nas maos
        for k, (px_, py_) in enumerate([(14 - back, 0), (220, 96 - back)]):
            pd = pedra_frames()[f % 4]
            comp(im, pd, max(0, px_), max(0, py_))
    return im

COLOSSOS = [
    ('colosso_1_emparedado', emparedado, 192, 160, 'Explosao', 4, [(90, 92), (96, 104), (92, 116), (100, 128)]),
    ('colosso_2_arrastao', arrastao, 384, 80, 'Motor', -4, [(360, 26), (366, 32), (362, 38)]),
    ('colosso_3_rasga_chao', rasgachao, 192, 112, "Dash d'agua", 4, [(60, 66), (64, 72), (62, 78)]),
    ('colosso_4_espectro_velado', espectro, 112, 192, 'Visao', 4, [(52, 20), (56, 30), (54, 38)]),
    ('colosso_5_tecela_de_agulhas', tecela, 224, 160, 'Raio', 0, [(106, 74), (112, 82), (118, 90)]),
    ('colosso_6_acorrentado', acorrentado, 256, 192, 'Furia', 4, [(70, 96), (76, 104)]),
    ('colosso_7_arremessador', arremessador, 256, 192, 'Infinito', -4, [(134, 126), (142, 134), (150, 140)]),
]

def all_colossos():
    out = {}
    for name, fn, w, h, power, rec, cr in COLOSSOS:
        out[name] = build(fn, w, h, rec, cr)
    out['colosso_6_acorrentado']['cadeados'] = [acorrentado('parado', 0, broken=k) for k in range(0, 9)]
    return out
