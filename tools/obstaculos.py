"""Obstaculos do mundo (quadrados, marrom/cinza) e da Mare (redondos, roxos), mais orbes de Eco."""
import math
from px import *

def finish(im):
    return outline(im)

# ---------- 1. Muralha quebrada 40x40 ----------
def muralha_base():
    im = new(40, 40)
    # perfil: topo serrilhado com degrau quebrado a direita
    top = [6]*6 + [2]*5 + [7]*5 + [3]*6 + [9]*4 + [14]*6 + [18]*6
    for x in range(1, 39):
        t = top[min(x, len(top)-1)]
        for y in range(t, 39):
            put(im, x, y, 'muralha')
    # tijolos
    for y in range(0, 40):
        for x in range(40):
            if not opaque(im, x, y): continue
            row = (y - 3) // 7
            off = 5 if row % 2 else 0
            if (y - 3) % 7 == 0 or (x + off) % 10 == 0:
                put(im, x, y, 'muralha_sombra')
            elif (y - 3) % 7 == 1 and (x + off) % 10 not in (0,):
                put(im, x, y, 'muralha_luz')
    # luz no topo do perfil
    for x in range(40):
        for y in range(40):
            if opaque(im, x, y):
                put(im, x, y, 'muralha_luz'); break
    # pedras soltas na base
    rect(im, 0, 36, 4, 38, 'muralha_sombra'); rect(im, 35, 35, 39, 38, 'muralha_sombra')
    return im

def cracks(im, paths, c='perigo'):
    for pth in paths:
        for (a, b) in zip(pth, pth[1:]):
            line(im, a[0], a[1], b[0], b[1], c, 1)

def obst_muralha():
    im = muralha_base()
    cracks(im, [[(8, 6), (11, 13), (9, 18), (14, 24), (12, 31)], [(14, 24), (21, 27), (26, 22), (31, 25)],
                [(21, 27), (20, 34), (24, 38)], [(26, 22), (25, 15)]])
    return [finish(im)]

def obst_muralha_quebra():
    frames = []
    base = muralha_base()
    pieces = []
    for by in range(0, 40, 10):
        for bx in range(0, 40, 10):
            pc = base.crop((bx, by, bx + 10, by + 10))
            if pc.getbbox(): pieces.append((bx, by, pc))
    for f in range(4):
        im = new(64, 56)
        for k, (bx, by, pc) in enumerate(pieces):
            vx = (bx - 15) * 0.18 + (hash01(k, 3) - 0.5) * 2.5
            vy = -3.5 - hash01(k, 5) * 2.5
            t = f * 1.6 + 0.6
            x = 12 + bx + vx * t * 2.2; y = 12 + by + vy * t * 2 + 1.2 * t * t
            p2 = pc.rotate(90 * ((k + f) % 4)) if f > 0 else pc
            if f == 3: p2 = p2.resize((6, 6), Image.NEAREST)
            im.alpha_composite(p2, (int(x), int(min(y, 50))))
        # poeira em pontilhado
        for k in range(14 + f * 6):
            x = int(32 + (hash01(k, f) - 0.5) * (20 + f * 14)); y = int(44 + (hash01(k, f + 9) - 0.6) * (10 + f * 6))
            if checker(x, y): put(im, x, y, 'muralha_luz' if k % 2 else 'muralha')
        frames.append(outline(im))
    return frames

# ---------- 2. Carroca tombada 64x36 ----------
def obst_carroca():
    frames = []
    for f in range(2):
        im = new(64, 36)
        # caixa inclinada de madeira
        poly(im, [(14, 10), (62, 4), (62, 30), (14, 33)], 'madeira')
        for k in range(4):
            y0 = 11 + k * 6
            line(im, 15, y0 + 5, 61, y0 - 1, 'madeira_sombra', 1)
        for x in (30, 46):
            line(im, x, 9, x, 33, 'madeira_sombra', 2)
        line(im, 14, 10, 62, 4, 'madeira_luz', 1)
        line(im, 15, 11, 61, 5, 'madeira_luz', 1)
        # barras de ferro
        line(im, 22, 9, 22, 33, 'ferro', 1); line(im, 54, 5, 54, 31, 'ferro', 1)
        # varal (lanca) caido para tras
        line(im, 60, 28, 63, 34, 'madeira_sombra', 2)
        # roda quebrada virada para a Rin (esquerda)
        cx, cy, r = 11, 24, 10
        disc(im, cx, cy, r, 'madeira_sombra')
        disc(im, cx, cy, r - 2, T)
        img = im
        for yy in range(36):
            for xx in range(64):
                if (xx - cx) ** 2 + (yy - cy) ** 2 <= (r - 2) ** 2 + 0.3: put(img, xx, yy, T)
        disc(im, cx, cy, r - 1.2, 'madeira') if False else None
        ring = new(64, 36)
        for yy in range(36):
            for xx in range(64):
                d = math.hypot(xx - cx, yy - cy)
                if r - 2.2 <= d <= r + 0.3: put(ring, xx, yy, 'madeira')
                if r - 2.2 <= d <= r - 1.2: put(ring, xx, yy, 'madeira_luz')
        # recorte: um pedaco do aro quebrado
        for yy in range(36):
            for xx in range(64):
                a = math.degrees(math.atan2(yy - cy, xx - cx)) % 360
                if 300 < a < 335: put(ring, xx, yy, T)
        comp(im, ring)
        ang0 = f * 22.5
        for k in range(4):
            a = math.radians(ang0 + k * 45)
            line(im, cx - math.cos(a) * (r - 2), cy - math.sin(a) * (r - 2), cx + math.cos(a) * (r - 2), cy + math.sin(a) * (r - 2), 'madeira_sombra', 1)
        rect(im, cx - 1, cy - 1, cx + 1, cy + 1, 'ferro_luz')
        # fitas de perigo nas pontas
        rect(im, 59, 3, 62, 9, 'perigo'); put(im, 63, 10 + f, 'perigo'); put(im, 63, 11 + f, 'perigo')
        rect(im, 59, 26, 62, 30, 'perigo')
        frames.append(finish(im))
    return frames

# ---------- 3. Estacas de ferro 48x20 ----------
def obst_estacas():
    frames = []
    for f in range(2):
        im = new(48, 20)
        rect(im, 1, 16, 46, 18, 'madeira_sombra'); rect(im, 1, 16, 46, 16, 'madeira')
        for k, h in enumerate([14, 17, 13, 16]):
            x = 3 + k * 11
            rect(im, x, 18 - h + 4, x + 4, 17, 'ferro')
            rect(im, x, 18 - h + 4, x, 17, 'ferro_luz')
            # ponta
            tip = 'perigo_luz' if f == 1 else 'perigo'
            yt = 18 - h
            for j in range(4):
                rect(im, x + 2 - (j // 2), yt + j, x + 2 + ((j + 1) // 2), yt + j, tip if j < 3 else 'perigo')
            put(im, x + 2, yt, 'W' if f == 1 else 'perigo_luz')
        frames.append(finish(im))
    return frames

# ---------- 4. Fosso 64x66 (6 px acima do chao + 60 abaixo) ----------
def obst_fosso():
    frames = []
    for f in range(2):
        im = new(64, 66)
        # buraco
        for y in range(6, 66):
            for x in range(8, 56):
                edge = 8 + int(2 * hash01(y // 3, 1)) if True else 8
                put(im, x, y, 'mare')
        # bordas de pedra quebrada
        for side in (0, 1):
            for k in range(5):
                bx = 1 + k % 2 if side == 0 else 55 - (k % 2)
                by = 4 + k * 12
                rect(im, bx if side == 0 else bx, by, (bx + 8) if side == 0 else (bx + 8), by + 9, 'chao')
                rect(im, bx, by, bx + 8, by, 'chao_luz')
                rect(im, bx, by + 9, bx + 8, by + 9, 'chao_sombra')
        # borda brilhante de perigo
        glow = 'perigo' if f == 0 else 'perigo_luz'
        for y in range(6, 66):
            put(im, 10 + (1 if (y // 5) % 2 else 0), y, glow)
            put(im, 53 - (1 if (y // 7) % 2 else 0), y, glow)
        line(im, 11, 7, 52, 7, glow, 1)
        # nevoa subindo em pontilhado
        for y in range(8, 40):
            for x in range(12, 52):
                v = hash01(x // 2, (y + f * 3) // 2, 7)
                if v > 0.86 and checker(x, y): put(im, x, y, 'mare_clara')
        frames.append(finish(im))
    return frames

# ---------- 5. Viga de portao caida 72x72 ----------
def obst_viga():
    frames = []
    for f in range(3):
        im = new(72, 72)
        # poste ao fundo (sem colisao), mais escuro
        rect(im, 62, 0, 68, 71, 'madeira_sombra'); rect(im, 63, 0, 63, 71, 'madeira')
        rect(im, 44, 0, 68, 3, 'madeira_sombra'); rect(im, 44, 0, 68, 0, 'madeira')
        # estandarte rasgado balancando
        sw = [0, 1, 2][f] - 1
        for y in range(4, 22):
            w0 = 47 + int(sw * (y - 4) / 9)
            ln = 12 if y < 17 else (12 - (y - 17) * 2)
            for x in range(w0, w0 + max(ln, 2)):
                if y > 18 and (x - w0) % 4 == 3: continue
                put(im, x, y, 'r')
        ex = 52 + (sw if sw > 0 else 0)
        for j, w in enumerate([0, 1, 2, 1, 0]):
            for x in range(ex - w, ex + w + 1):
                if abs(x - ex) == w: put(im, x, 8 + j, 'R')
        # viga horizontal na altura da cabeca (base a 36 px do chao -> y 26..35)
        rect(im, 0, 26, 64, 35, 'madeira')
        rect(im, 0, 26, 64, 27, 'madeira_luz')
        rect(im, 0, 34, 64, 35, 'madeira_sombra')
        for x in (14, 30, 46):
            line(im, x, 28, x + 3, 33, 'madeira_sombra', 1)
        # abracadeira de ferro
        rect(im, 58, 24, 61, 37, 'ferro'); rect(im, 58, 24, 58, 37, 'ferro_luz')
        # faixa de perigo na ponta que pega a cabeca
        rect(im, 0, 26, 5, 35, 'perigo'); rect(im, 2, 26, 3, 35, 'perigo_luz')
        frames.append(finish(im))
    return frames

# ---------- Criaturas da Mare ----------
def eyes(im, pts, w=3, h=2):
    for (x, y) in pts:
        rect(im, x, y, x + w - 1, y + h - 1, 'perigo')
        put(im, x, y, 'perigo_luz')

def obst_mariposa():
    frames = []
    wing = [-6, -1, 5, -1]
    for f in range(4):
        im = new(32, 24)
        bob = [0, -1, 0, 1][f]
        cx, cy = 16, 13 + bob
        a = wing[f]
        for side in (-1, 1):
            tip = (cx + side * 14, cy - 2 + a)
            low = (cx + side * 10, cy + 5 + a // 2)
            poly(im, [(cx, cy - 1), tip, (cx + side * 12, cy + 1 + a // 2), low, (cx + side * 2, cy + 3)], 'mare_clara')
            # rasgos na asa
            for k in range(3):
                put(im, cx + side * (7 + k * 2), cy + 2 + a // 2 + (k % 2), T)
            line(im, cx + side * 2, cy, tip[0] - side * 2, tip[1] + 1, 'mare_luz', 1)
        ellipse(im, cx - 4, cy - 3, cx + 4, cy + 4, 'mare')
        ellipse(im, cx - 3, cy - 3, cx + 3, cy + 1, 'mare_clara')
        # antenas
        put(im, cx - 2, cy - 4, 'mare'); put(im, cx - 3, cy - 5, 'mare')
        put(im, cx + 2, cy - 4, 'mare'); put(im, cx + 3, cy - 5, 'mare')
        o = outline(im)
        eyes(o, [(cx - 4, cy - 1), (cx + 1, cy - 1)])
        # po de nevoa em pontilhado
        for k in range(4):
            x = int(cx - 8 + hash01(k, f) * 16); y = int(cy + 7 + hash01(k, f + 4) * 4)
            put(o, x, y, 'mare_clara')
        frames.append(o)
    return frames

def obst_lesma():
    frames = []
    for f in range(4):
        im = new(32, 16)
        sq = [0, 1, 2, 1][f]  # compressao do rastejo
        L = 26 - sq * 2; x0 = 2 + sq
        hh = 8 + sq
        ellipse(im, x0, 15 - hh, x0 + L, 15, 'mare')
        ellipse(im, x0 + 2, 15 - hh, x0 + L - 3, 15 - hh // 2 + 1, 'mare_clara')
        # corcovas do dorso
        for k in range(3):
            put(im, x0 + 7 + k * 6, 15 - hh, 'mare_luz'); put(im, x0 + 8 + k * 6, 15 - hh, 'mare_luz')
        rect(im, x0, 14, x0 + L, 15, 'mare')
        o = outline(im)
        eyes(o, [(x0 + 2, 15 - hh + 3), (x0 + 6, 15 - hh + 2), (x0 + 10, 15 - hh + 3)], 2, 2)
        # rastro em pontilhado atras (direita)
        for x in range(x0 + L + 2, 32):
            if (x + f) % 2 == 0: put(o, x, 15, 'mare_clara')
        frames.append(o)
    return frames

def obst_sapo():
    frames = []
    # (esticar, altura do corpo, deslocamento y, pernas)
    poses = [(0, 11, 0, 'sent'), (0, 9, 2, 'agacha'), (1, 13, -4, 'salta'), (1, 12, -8, 'ar'), (0, 12, -6, 'ar2'), (0, 10, 1, 'cai')]
    for f, (st, bh, dy, mode) in enumerate(poses):
        im = new(32, 32)
        base = 31 + min(dy, 0)
        bw = 22 - (2 if mode in ('salta', 'ar') else 0) + (2 if mode in ('agacha', 'cai') else 0)
        cx = 16
        top = base - bh - 6
        ellipse(im, cx - bw // 2, top, cx + bw // 2, base - 2, 'mare_clara')
        ellipse(im, cx - bw // 2 + 4, top + bh // 2 + 1, cx + bw // 2 - 2, base - 2, 'mare_luz')
        # olhos no alto (bolhas)
        disc(im, cx - 6, top + 1, 3, 'mare_clara'); disc(im, cx + 4, top + 1, 3, 'mare_clara')
        # pernas
        if mode in ('salta', 'ar', 'ar2'):
            line(im, cx + 6, base - 3, cx + 12, base + (2 if mode == 'salta' else -1), 'mare', 3)
            line(im, cx - 8, base - 4, cx - 13, base - 1, 'mare', 2)
        else:
            ellipse(im, cx + 3, base - 6, cx + 12, base, 'mare')
            rect(im, cx - 10, base - 2, cx - 6, base, 'mare')
        # boca larga
        line(im, cx - bw // 2 + 2, top + bh // 2 + 1, cx + 3, top + bh // 2 + 2, 'mare', 1)
        o = outline(im)
        eyes(o, [(cx - 8, top), (cx + 3, top)], 3, 2)
        frames.append(o)
    return frames

# ---------- Orbes de Eco ----------
def orbe():
    frames = []
    for f in range(6):
        im = new(20, 20)
        c = 9.5
        pul = [0, 0.4, 0.8, 1.0, 0.6, 0.2][f]
        for y in range(20):
            for x in range(20):
                d = math.hypot(x - c, y - c)
                if d <= 6.2: put(im, x, y, '#1B7C86')
                if d <= 5.2: put(im, x, y, '#5CF2E0')
                if d <= 2.5 + pul: put(im, x, y, '#B8FFF6')
        # brilho que gira
        a = f * math.pi / 3
        hx_, hy_ = c + math.cos(a) * 3, c + math.sin(a) * 3
        put(im, hx_, hy_, 'W')
        put(im, c - 2, c - 3, 'W')
        o = outline(im, '#1B7C86') if False else im
        # halo pontilhado
        for y in range(20):
            for x in range(20):
                d = math.hypot(x - c, y - c)
                if 7.0 <= d <= 8.2 + pul and checker(x, y) and not opaque(o, x, y): put(o, x, y, '#5CF2E0')
        # cruz de brilho
        if f in (2, 3):
            for k in range(1, 4):
                put(o, c + 7 + k, c, 'W') if False else None
            put(o, 9, 0, 'W'); put(o, 9, 19, 'W'); put(o, 0, 9, 'W'); put(o, 19, 9, 'W')
        frames.append(o)
    return frames

def orbe_coleta():
    frames = []
    for f in range(4):
        im = new(32, 32)
        r = 4 + f * 4
        for y in range(32):
            for x in range(32):
                d = math.hypot(x - 15.5, y - 15.5)
                if r - 1.2 <= d <= r + 0.2 and (f < 2 or checker(x, y)): put(im, x, y, '#5CF2E0' if f < 3 else '#1B7C86')
                if f == 0 and d < 3: put(im, x, y, 'W')
        for k in range(6):
            a = k * math.pi / 3 + 0.3
            rr = r + 2
            put(im, 15.5 + math.cos(a) * rr, 15.5 + math.sin(a) * rr, 'W' if f < 2 else '#5CF2E0')
        frames.append(im)
    return frames

OBST = {
    'obstaculos/obstaculo_muralha': (obst_muralha, 0, 'pular'),
    'obstaculos/obstaculo_muralha_quebra': (obst_muralha_quebra, 20, 'ao ser destruida por Explosao'),
    'obstaculos/obstaculo_carroca': (obst_carroca, 6, 'pular (pulo longo)'),
    'obstaculos/obstaculo_estacas': (obst_estacas, 2, 'pular ou Dash d\'agua'),
    'obstaculos/obstaculo_fosso': (obst_fosso, 4, 'pular ou Dash d\'agua'),
    'obstaculos/obstaculo_viga': (obst_viga, 6, 'abaixar'),
    'obstaculos/obstaculo_mariposa': (obst_mariposa, 10, 'abaixar'),
    'obstaculos/obstaculo_lesma': (obst_lesma, 8, 'pular'),
    'obstaculos/obstaculo_sapo': (obst_sapo, 10, 'pular no tempo certo'),
    'orbes/orbe_eco': (orbe, 10, 'coletavel'),
    'orbes/orbe_eco_coleta': (orbe_coleta, 20, 'efeito ao coletar, uma vez'),
}
