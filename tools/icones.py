"""Icones dos 7 botoes de poder (64x64) e icone do app (base 32x32 ampliada 6x e 16x)."""
import math
from px import *
from rin import head_img

def button(main, dark=None):
    im = new(64, 64)
    r = 10
    for y in range(64):
        for x in range(64):
            dx = max(r - x, 0, x - (63 - r)); dy = max(r - y, 0, y - (63 - r))
            d = math.hypot(dx, dy)
            if d <= r:
                c = 'botao_fundo'
                if d > r - 3 and (dx or dy) or x < 3 or y < 3 or x > 60 or y > 60:
                    c = main
                if y < 30 and c == 'botao_fundo' and bayer(x, y) < (30 - y) / 60: c = 'botao_fundo_luz'
                put(im, x, y, c)
    # borda interna escura e contorno externo
    for y in range(64):
        for x in range(64):
            if im.getpixel((x, y)) == col('botao_fundo') or im.getpixel((x, y)) == col('botao_fundo_luz'):
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    v = im.getpixel((min(63, max(0, x + dx)), min(63, max(0, y + dy))))
                    if v == col(main): put(im, x, y, 'O'); break
    return im

def star(im, cx, cy, r1, r2, n, c, rot=0):
    pts = []
    for k in range(n * 2):
        a = rot + k * math.pi / n - math.pi / 2
        r = r1 if k % 2 == 0 else r2
        pts.append((cx + math.cos(a) * r, cy + math.sin(a) * r))
    poly(im, pts, c)

def sym(fn):
    lay = new(64, 64); fn(lay); return outline(lay)

def ic_explosao():
    o, y_, w = PODER['explosao']
    im = button(o)
    def f(l):
        star(l, 32, 32, 22, 9, 8, o, rot=math.pi / 8)
        star(l, 32, 32, 14, 6, 8, y_, rot=math.pi / 8)
        disc(l, 32, 32, 4, w)
    comp(im, sym(f))
    for (x, y) in [(12, 14), (52, 12), (50, 52), (13, 50)]:
        put(im, x, y, y_); put(im, x + 1, y, w)
    return im

def ic_motor():
    g, dg, st = PODER['motor']
    im = button(g)
    def f(l):
        for k, x0 in enumerate((22, 36)):
            poly(l, [(x0, 16), (x0 + 8, 16), (x0 + 20, 32), (x0 + 8, 48), (x0, 48), (x0 + 12, 32)], g)
            line(l, x0 + 8, 47, x0 + 19, 33, dg, 1)
    comp(im, sym(f))
    for k, y in enumerate((22, 32, 42)):
        line(im, 8 + (k % 2) * 3, y, 18 + (k % 2) * 3, y, st, 2)
    return im

def ic_dash_agua():
    b, lb, w = PODER['dash_agua']
    im = button(b)
    def f(l):
        for x in range(12, 54):
            ys = 34 + 5 * math.sin((x - 12) * 0.22)
            for y in range(int(ys), 50): put(l, x, y, b if y > ys + 3 else lb)
        # crista que enrola
        for k in range(14):
            a = math.pi * 0.9 * k / 13
            x = 44 + 8 * math.cos(a + 0.3); y = 30 - 8 * math.sin(a + 0.3)
            stamp(l, x, y, 3, lb)
        # prancha d'agua
        rect(l, 14, 50, 50, 52, lb)
    comp(im, sym(f))
    for (x, y) in [(20, 33), (26, 37), (36, 29), (47, 23), (40, 23), (16, 48), (30, 49)]:
        put(im, x, y, w); put(im, x + 1, y, w)
    return im

def ic_furia():
    c, lc, w = PODER['furia']
    im = button(c)
    def f(l):
        for k in range(8):
            a = k * math.pi / 4 - math.pi / 2
            for t in range(-3, 4):
                aa = a + t * 0.06
                stamp(l, 32 + math.cos(aa) * 20, 32 + math.sin(aa) * 20, 3, c)
        # chama central
        poly(l, [(32, 16), (40, 30), (41, 38), (36, 45), (28, 45), (23, 38), (25, 29), (29, 33)], c)
        poly(l, [(32, 26), (36, 34), (35, 41), (29, 41), (28, 35)], lc)
        disc(l, 32, 39, 2, w)
    comp(im, sym(f))
    return im

def ic_raio():
    y_, v, w = PODER['raio']
    im = button(y_)
    def f(l):
        poly(l, [(36, 8), (18, 36), (30, 36), (24, 56), (46, 26), (34, 26), (42, 8)], y_)
        line(l, 37, 10, 24, 33, w, 1)
    lay = new(64, 64); f(lay)
    comp(im, outline(outline(lay, v), 'O'))
    return im

def ic_visao():
    v, k_, lv = PODER['visao']
    im = button(v)
    def f(l):
        for x in range(10, 55):
            t = (x - 32) / 22
            hh = 13 * math.sqrt(max(0, 1 - t * t))
            for y in range(int(32 - hh), int(32 + hh) + 1): put(l, x, y, lv)
        disc(l, 32, 32, 10, v)
        disc(l, 32, 32, 5, 'O')
        put(l, 29, 28, 'W'); put(l, 30, 28, 'W'); put(l, 29, 29, 'W')
    comp(im, sym(f))
    # onda de observacao em arcos
    for r in (24, 28):
        for k in range(40):
            a = -math.pi * 0.35 + k * math.pi * 0.7 / 39
            if k % 3 != 2:
                put(im, 32 + math.cos(a - math.pi / 2) * r * 0 + math.sin(a) * r, 32 - math.cos(a) * r, lv)
    return im

def ic_infinito():
    t, dt, w = PODER['infinito']
    im = button(t)
    def f(l):
        for y in range(64):
            for x in range(64):
                d = math.hypot(x - 32, y - 36)
                if 17 <= d <= 20 and y <= 44: put(l, x, y, t)
                elif d < 17 and y <= 44 and checker(x, y): put(l, x, y, dt)
        rect(l, 10, 44, 54, 46, t)
        # arco de brilho
        for k in range(10):
            a = math.pi * (1.15 + k * 0.03)
            put(l, 32 + math.cos(a) * 14, 36 + math.sin(a) * 14, w)
        # anel de lentidao
        disc(l, 32, 36, 3, w)
    comp(im, sym(f))
    return im

ICONES = {
    'ui/poderes/poder_explosao': ic_explosao, 'ui/poderes/poder_motor': ic_motor,
    'ui/poderes/poder_dash_agua': ic_dash_agua, 'ui/poderes/poder_furia': ic_furia,
    'ui/poderes/poder_raio': ic_raio, 'ui/poderes/poder_visao': ic_visao,
    'ui/poderes/poder_infinito': ic_infinito,
}

def app_base():
    im = Image.new('RGBA', (32, 32), col('ceu_alto'))
    for y in range(32):
        for x in range(32):
            if y < 10: c = 'ceu_alto'
            elif y < 14: c = 'ceu_medio' if bayer(x, y) < (y - 9) / 5 else 'ceu_alto'
            elif y < 18: c = 'ceu_medio'
            elif y < 22: c = 'ceu_baixo' if bayer(x, y) < (y - 17) / 5 else 'ceu_medio'
            else: c = 'ceu_baixo'
            put(im, x, y, c)
    # sol
    disc(im, 24, 9, 4, 'sol')
    # Mare embaixo
    for x in range(32):
        top = 27 + math.sin(x * 0.5) * 1.2
        for y in range(int(top), 32): put(im, x, y, 'mare' if y > top + 1 else 'mare_clara')
    lay = new(32, 32)
    # ombros com jaqueta
    rect(lay, 9, 22, 22, 31, 'J'); rect(lay, 9, 22, 11, 31, 'j')
    line(lay, 21, 23, 13, 31, 'A', 1)
    put(lay, 18, 26, 'E')  # broche de Eco na alca
    comp(im, outline(lay))
    # lenco: volta no pescoco e cauda ao vento
    sc = new(32, 32)
    rect(sc, 10, 20, 21, 22, 'R'); rect(sc, 10, 22, 20, 22, 'r')
    for x in range(1, 11):
        y = 20 + int(1.5 * math.sin(x * 0.7))
        put(sc, x, y, 'R'); put(sc, x, y + 1, 'R'); put(sc, x, y + 2, 'r')
    comp(im, outline(sc))
    hd = new(32, 32); comp(hd, head_img('determinada'), 9, 7)
    # rabo de cavalo
    for i in range(4): put(hd, 9 - i, 12 + i // 2, 'h'); put(hd, 9 - i, 13 + i // 2, 'h')
    comp(im, outline(hd))
    # brilho de Eco ao redor da lanterna

    return im

def app_icons():
    b = app_base()
    return {'icones/app_icone_192': scale(b, 6), 'icones/app_icone_512': scale(b, 16), '_base': b}
