"""Rig da Rin: cada quadro 32x48 e desenhado a partir de uma pose."""
import math
from px import *

FW, FH = 32, 48

# Cabeca (preenchimento; o contorno e gerado). Olhando para a direita.
HEAD = [
    "....HHHHHH....",
    "..HHHHHHHHHH..",
    ".HHHHHHHHHHHH.",
    "HHHhHHHHHHHHHH",
    "HhHHHHHHHHHSHH",
    "hhHHHHHHHHSSSH",
    "hhhHHHHSSSSSSS",
    "hhhHHsSSSSOOSS",
    "hhhhsSSSSSEOSSS",
    "hhhhsSSSSSEESS",
    ".hhh.sSSSSSSSS",
    ".hh...sSSSSOs.",
    "......ssSSSS..",
]
EXPR = {
    'normal': {},
    'aberta': {(11, 11): 'O', (11, 10): 'O', (12, 11): 'S', (12, 10): 'h'},
    'careta': {(7, 10): 'O', (7, 11): 'O', (8, 10): 'S', (8, 11): 'O', (9, 10): 'S', (9, 11): 'S',
               (11, 10): 'O', (11, 11): 'O', (11, 12): 'O'},
    'fechados': {(7, 10): 'S', (7, 11): 'S', (8, 10): 'O', (8, 11): 'O', (9, 10): 'S', (9, 11): 'S',
                 (11, 11): 's', (11, 12): 'S'},
    'determinada': {(7, 12): 'O', (11, 11): 'O', (11, 12): 'O'},
}

def head_img(expr='normal'):
    w = max(len(r) for r in HEAD); h = len(HEAD)
    im = new(w, h)
    rows = [list(r.ljust(w, '.')) for r in HEAD]
    for (ry, rx), ch in EXPR[expr].items():
        rows[ry][rx] = ch
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch != '.': put(im, x, y, ch)
    return im

def dirv(a):
    a = math.radians(a)
    return math.sin(a), math.cos(a)

def ik(H, Tg, l1=9, l2=9, kdir=1):
    dx, dy = Tg[0] - H[0], Tg[1] - H[1]
    d = math.hypot(dx, dy)
    d = min(d, l1 + l2 - 0.01); d = max(d, 1e-3)
    ux, uy = dx / d, dy / d
    a = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
    hh = math.sqrt(max(l1 * l1 - a * a, 0))
    px_, py_ = uy, -ux
    K = (H[0] + ux * a + px_ * hh * kdir, H[1] + uy * a + py_ * hh * kdir)
    Tn = (H[0] + ux * d, H[1] + uy * d)
    return K, Tn

def part(fn, ol=True):
    im = new(FW, FH)
    fn(im)
    return outline(im) if ol else im

def leg(H, Tg, main, shade, boot, kdir=1):
    K, A = ik(H, Tg, kdir=kdir)
    def f(im):
        line(im, H[0], H[1], K[0], K[1], main, 4)
        line(im, K[0], K[1], A[0], A[1], main, 3)
        # sombra na parte de tras da canela
        sx, sy = A[0] - K[0], A[1] - K[1]
        n = math.hypot(sx, sy) or 1
        sx, sy = sx / n, sy / n
        tx, ty = sy, -sx  # direcao do bico
        line(im, K[0] - tx, K[1] - ty + 1, A[0] - tx, A[1] - ty, shade, 1)
        # bota
        line(im, A[0] - tx * 1, A[1] - ty * 1, A[0] + tx * 3, A[1] + ty * 3, boot, 3)
        line(im, A[0] - tx * 1 + sx, A[1] - ty + sy, A[0] + tx * 3 + sx, A[1] + ty * 3 + sy, 'O', 1)
    return part(f)

def arm(Sh, a1, bend, sleeve, shade, hand):
    ux, uy = dirv(a1)
    E = (Sh[0] + ux * 6, Sh[1] + uy * 6)
    vx, vy = dirv(a1 + bend)
    Hd = (E[0] + vx * 5, E[1] + vy * 5)
    def f(im):
        line(im, Sh[0], Sh[1], E[0], E[1], sleeve, 3)
        line(im, E[0], E[1], Hd[0] - vx, Hd[1] - vy, sleeve, 3)
        put(im, E[0] + uy * 1, E[1] - ux * 1, shade) if False else None
        rect(im, round(Hd[0]) - 1, round(Hd[1]) - 1, round(Hd[0]), round(Hd[1]), hand)
    return part(f)

def scarf_tail(N, phase, length, lift, amp=2.0):
    def f(im):
        def path(L, off, lf, am, ph):
            pts = []
            for i in range(L + 1):
                t = i / L
                pts.append((N[0] - i, N[1] + off + lf * t ** 1.4 + am * math.sin(ph + i * 0.5) * t))
            return pts
        main = path(length, 0, lift, amp, phase)
        for (x0, y0), (x1, y1) in zip(main, main[1:]):
            line(im, x0, y0 + 1, x1, y1 + 1, 'r', 1)
            line(im, x0, y0, x1, y1, 'R', 1)
            line(im, x0, y0 - 1, x1, y1 - 1, 'R', 1)
        # ponta franjada
        x, y = main[-1]; put(im, x - 1, y, 'R'); put(im, x - 1, y + 2, 'r')
        sec = path(int(length * 0.65), 3, lift + 1.5, amp * 0.9, phase + 1.9)
        for (x0, y0), (x1, y1) in zip(sec, sec[1:]):
            line(im, x0, y0, x1, y1, 'r', 1)
            line(im, x0, y0 - 1, x1, y1 - 1, 'R', 1)
    return part(f)

def draw_pose(p):
    im = new(FW, FH)
    hip = p['hip']
    lean = p.get('lean', (3, -12))
    sh = (hip[0] + lean[0], hip[1] + lean[1])
    L = math.hypot(*lean); ux, uy = lean[0] / L, lean[1] / L
    nx, ny = -uy, ux  # perpendicular (aponta para a frente do corpo)
    expr = p.get('expr', 'normal')
    hd = p.get('head', (0, 0))
    head = head_img(expr)
    hox = round(sh[0] - 5 + hd[0]); hoy = round(sh[1] - 12 + hd[1])
    neck = (sh[0] - 1 + hd[0] * 0.5, sh[1] - 1)
    # 2. braco de tras
    comp(im, arm((sh[0] - 1, sh[1] + 1), *p['armB'], 'j', 'j', 's'))
    # 3. perna de tras
    comp(im, leg((hip[0] - 1, hip[1]), p['legB'], 'c', 'O', 'c', p.get('kB', 1)))
    # 4. bolsa nas costas
    bdy = p.get('bag_dy', 0)
    bx = round(hip[0] - ux * 5 - nx * 5 - 4); by = round(hip[1] - 9 + bdy + uy * 0)
    bx = round(sh[0] - nx * 4 - 7 + (hip[0] - sh[0]) * 0.35); by = round(sh[1] + 4 + bdy)
    def fbag(b):
        rect(b, bx, by, bx + 6, by + 5, 'B')
        rect(b, bx, by, bx + 6, by + 1, 'A')
        put(b, bx + 3, by + 2, 'A')
        rect(b, bx, by + 5, bx + 6, by + 5, 'A')
        if p.get('letter', True):
            rect(b, bx + 1, by - 2, bx + 4, by - 1, 'W'); put(b, bx + 3, by - 1, 'R')
    comp(im, part(fbag))
    # 5. rabo de cavalo
    pa = p.get('pony', 0)
    def fpony(b):
        x0, y0 = hox + 1, hoy + 5
        for i in range(6):
            ang = math.radians(200 + pa + i * 6)
            x = x0 + math.cos(ang) * i * 1.1
            y = y0 - math.sin(ang) * i * 1.1 + i * 0.25
            w = 3 if i < 3 else 2
            for k in range(w): put(b, x, y + k - 1, 'H' if k == 0 else 'h')
    comp(im, part(fpony))
    # 5b. cauda do lenco, por cima da bolsa
    N = (round(sh[0] + hd[0]) - 4, round(sh[1]) + 1)
    comp(im, scarf_tail(N, p.get('sphase', 0), p.get('slen', 13), p.get('slift', 0), p.get('samp', 2.0)))
    # 6. tronco (jaqueta)
    def ftorso(b):
        c1 = (hip[0] - nx * 3.5, hip[1] - ny * 3.5); c2 = (hip[0] + nx * 3.5, hip[1] + ny * 3.5)
        c3 = (sh[0] + nx * 3.5, sh[1] + ny * 3.5); c4 = (sh[0] - nx * 3.5, sh[1] - ny * 3.5)
        poly(b, [c1, c2, c3, c4], 'J')
        # sombra nas costas
        line(b, c1[0] + nx, c1[1] + ny, c4[0] + nx, c4[1] + ny, 'j', 2)
        # barra da jaqueta e cinto
        line(b, c1[0] - ux, c1[1] - uy, c2[0] - ux, c2[1] - uy, 'j', 1)
        # aba da jaqueta que balanca atras
        fl = p.get('flap', 0)
        # broche de Eco
        put(b, sh[0] + nx * 1.5 + ux * 3, sh[1] + ny * 1.5 + uy * 3, 'E')
    comp(im, part(ftorso))
    # 7. perna da frente
    comp(im, leg((hip[0] + 1, hip[1]), p['legA'], 'C', 'c', 'c', p.get('kA', 1)))
    # 9. cabeca
    hl = new(FW, FH); comp(hl, head, hox, hoy)
    comp(im, outline(hl))
    # 9b. lenco no pescoco (por cima do queixo)
    def fwrap(b):
        x0 = round(sh[0] + hd[0]) - 2; y0 = round(sh[1])
        rect(b, x0, y0, x0 + 6, y0 + 1, 'R')
        rect(b, x0, y0 + 2, x0 + 5, y0 + 2, 'r')
        put(b, x0 + 3, y0 + 1, 'r')
        rect(b, x0 - 2, y0 + 1, x0 - 1, y0 + 3, 'R'); put(b, x0 - 2, y0 + 3, 'r')
    comp(im, part(fwrap))
    # 10. alca + lanterna
    def fstrap(b):
        sx0, sy0 = sh[0] + nx * 2.5 + ux * 1, sh[1] + ny * 2.5 + uy * 1
        line(b, sx0, sy0, bx + 6, by + 1, 'A', 1)
    comp(im, part(fstrap, ol=False))
    lit = p.get('lamp', 1)
    def flamp(b):
        lx, ly = bx + 5, by + 2
        rect(b, lx, ly, lx + 2, ly + 3, 'A')
        put(b, lx + 1, ly + 1, 'E' if lit else 'A')
        put(b, lx + 1, ly + 2, 'W' if lit == 2 else ('E' if lit else 'A'))
    comp(im, part(flamp))
    # 11. braco da frente
    comp(im, arm((sh[0] + 0, sh[1] + 1), *p['armF'], 'J', 'j', 'S'))
    for (x, y, c) in p.get('extra', []):
        put(im, x, y, c)
    return im

# ---------------- ANIMACOES ----------------
BOB = [0, 1, 0, -1, 0, 1, 0, -1]
LEG = [(7, 45), (2, 45), (-3, 45), (-8, 43), (-10, 38), (-5, 35), (3, 37), (7, 41)]

def run_pose(i, n=8):
    ph = 2 * math.pi * i / n
    hy = 29 + BOB[i]
    hip = (14, hy)
    def lg(k):
        dx, y = LEG[k % 8]
        if y >= 45: y = 45
        else: y = y + BOB[i]
        return (hip[0] + dx, y)
    a = 45 * math.cos(ph)
    return dict(hip=hip, lean=(3, -12), legA=lg(i), legB=lg(i + 4),
                armF=(-a, 95), armB=(a, 95),
                sphase=ph * 2, slen=12, slift=-1, samp=1.6,
                pony=-6 * BOB[i] + 4 * math.sin(ph * 2), bag_dy=BOB[(i - 1) % 8], flap=(i % 2),
                lamp=2 if (i // 2) % 2 == 0 else 1, head=(1, 0))

def run_frames():
    return [draw_pose(run_pose(i)) for i in range(8)]

def idle_frames():
    out = []
    for i in range(4):
        b = [0, 0, 1, 1][i]
        hip = (14, 30)
        p = dict(hip=hip, lean=(1, -12 + b), legA=(17, 45), legB=(12, 45), armF=(8, 20), armB=(-6, 20),
                 sphase=i * math.pi / 2, slen=9, slift=4, samp=1.2, pony=10 + b * 4, bag_dy=b,
                 lamp=2 if i < 2 else 1, head=(0, b), expr='normal' if i != 3 else 'determinada')
        out.append(draw_pose(p))
    return out

def jump_frames():
    base = dict(sphase=1.0, samp=1.0, head=(1, 0), lamp=2)
    up = dict(base, hip=(14, 27), lean=(3, -12), legA=(21, 37), legB=(8, 43), armF=(55, 65), armB=(-70, 60),
              slen=12, slift=5, expr='aberta', pony=-14, bag_dy=1)
    apex = dict(base, hip=(14, 28), lean=(2, -12), legA=(20, 39), legB=(12, 40), armF=(85, -15), armB=(-95, 20),
                slen=13, slift=0, expr='aberta', pony=0, bag_dy=0, kB=1)
    fall = dict(base, hip=(14, 28), lean=(2, -12), legA=(18, 45), legB=(10, 44), armF=(100, -20), armB=(-120, 0),
                slen=12, slift=-6, expr='normal', pony=20, bag_dy=-1)
    return [draw_pose(up), draw_pose(apex), draw_pose(fall)]

def land_frames():
    f1 = dict(hip=(14, 32), lean=(4, -11), legA=(19, 45), legB=(10, 45), armF=(40, 60), armB=(-40, 60),
              sphase=0.5, slen=12, slift=3, pony=14, bag_dy=2, head=(1, 1), expr='determinada')
    f2 = dict(f1, hip=(14, 30), lean=(3, -12), bag_dy=1, head=(1, 0), pony=8, slift=1)
    return [draw_pose(f1), draw_pose(f2)]

def dust(im, x, y, k):
    pts = [(0, 0), (1, -1), (-1, -1), (2, 0), (-2, 0), (0, -2), (3, -1), (-3, -1)]
    for j, (dx, dy) in enumerate(pts[:3 + k * 2]):
        put(im, x + dx - k, y + dy, 'j' if j % 2 else 'J')

def slide_frames():
    out = []
    poses = [
        dict(hip=(13, 37), lean=(7, -9), legA=(21, 45), legB=(3, 44), armF=(-60, 40), armB=(-30, 40),
             sphase=0.0, slen=12, slift=-1, pony=-10, bag_dy=0, head=(1, 0), expr='determinada', kB=1),
        dict(hip=(12, 41), lean=(9, -6), legA=(20, 45), legB=(0, 45), armF=(-80, 20), armB=(-60, 30),
             sphase=0.8, slen=13, slift=-2, samp=0.8, pony=-20, bag_dy=0, head=(1, 1), expr='determinada', kB=-1),
    ]
    out.append(draw_pose(poses[0]))
    out.append(draw_pose(poses[1]))
    for k in range(2):
        p = dict(poses[1], sphase=1.6 + k * 1.6, lamp=2 if k == 0 else 1)
        im = draw_pose(p)
        dust(im, 2 + k, 46, 1 + k)
        dust(im, 22 - k, 46, k)
        out.append(im)
    out[1] = out[1]
    dust(out[1], 3, 46, 0)
    return out

def stars(im, pts):
    for (x, y) in pts:
        put(im, x, y, '#FFD23F'); put(im, x - 1, y, '#FFD23F'); put(im, x + 1, y, '#FFD23F')
        put(im, x, y - 1, '#FFD23F'); put(im, x, y + 1, '#FFD23F'); put(im, x, y, 'W')

def hurt_frames():
    f0 = draw_pose(run_pose(0))
    flash = silhouette(f0, '#FFFFFF', 'W')
    flash = fill_all(f0, '#FFFFFF')
    flash = outline(flash.copy(), 'O') if False else flash
    stars(flash, [(25, 4), (5, 8), (28, 20)])
    trip = dict(hip=(14, 31), lean=(8, -9), legA=(22, 45), legB=(5, 42), armF=(-150, 40), armB=(160, 30),
                sphase=2.0, slen=12, slift=-4, samp=2.5, pony=-25, bag_dy=-2, head=(2, 1), expr='careta')
    rec = dict(hip=(14, 30), lean=(5, -11), legA=(18, 45), legB=(8, 44), armF=(120, 30), armB=(-30, 60),
               sphase=3.0, slen=12, slift=-1, samp=2.0, pony=-5, bag_dy=1, head=(1, 0), expr='careta')
    t = draw_pose(trip); stars(t, [(27, 6)])
    return [flash, t, draw_pose(rec)]

def letter(im, x, y, tilt=0):
    rect(im, x, y, x + 4, y + 2, 'W')
    put(im, x + 2, y + 1, 'R')
    o = outline(im)
    return o

def mare_cover(im, level, seed=0):
    """Cobre de baixo para cima com nevoa da Mare em pontilhado."""
    out = im.copy()
    top = FH - level
    for y in range(FH):
        for x in range(FW):
            wave = 2 * math.sin(x * 0.5 + seed) + ((x - 15) / 16.0) ** 2 * 14
            d = (y - (top + wave))
            if d > 3:
                put(out, x, y, 'mare')
            elif d > 0:
                if bayer(x, y) < 0.55: put(out, x, y, 'mare_clara')
            elif d > -3 and out.getpixel((x, y))[3] > 0:
                if bayer(x, y) < 0.35: put(out, x, y, 'mare_clara')
    # bolhas da nevoa
    for k in range(6):
        x = int(hash01(k, seed) * FW); y = int(top - 2 - hash01(k, seed + 7) * 6)
        if 0 <= y < FH: put(out, x, y, 'mare_clara')
    return out

def gameover_frames():
    kneel = dict(hip=(14, 38), lean=(6, -10), legA=(22, 45), legB=(5, 45), armF=(25, 10), armB=(10, 10),
                 sphase=0.5, slen=10, slift=5, samp=0.8, pony=25, bag_dy=1, head=(1, 2), expr='fechados', kB=-1)
    f0 = draw_pose(kneel)
    nolet = draw_pose(dict(kneel, letter=False, lamp=0))
    sil = silhouette(nolet, 'mare_clara', 'mare')
    f1 = sil.copy(); comp(f1, letter(new(FW, FH), 2, 20))
    f2 = mare_cover(sil, 16, 1); comp(f2, letter(new(FW, FH), 0, 30))
    f3 = mare_cover(sil, 34, 2)
    f3b = new(FW, FH); comp(f3b, f3)
    f4 = mare_cover(new(FW, FH), 46, 3)
    f4 = new(FW, FH); f4 = mare_cover(f4, 20, 4)
    # quadro 4: so a nevoa baixando e um brilho da carta
    f5 = new(FW, FH)
    return [f0, f1, f2, f3b, f4, f5]

def power_frames():
    p1 = dict(run_pose(0), armF=(70, 10), armB=(60, 20), expr='determinada')
    p2 = dict(run_pose(1), armF=(90, 0), armB=(80, 5), expr='aberta')
    return [draw_pose(p1), draw_pose(p2)]

ANIMS = {
    'rin_correr': (run_frames, 12, True, 'ciclo de corrida; subir para 18 fps em velocidade alta'),
    'rin_parada': (idle_frames, 4, True, 'tela inicial, respira'),
    'rin_pular': (jump_frames, 0, False, 'quadros fixos: 0 subida (vy<-200), 1 apice (|vy|<=200), 2 queda (vy>200)'),
    'rin_aterrissar': (land_frames, 15, False, 'toca uma vez ao pousar'),
    'rin_abaixar': (slide_frames, 10, False, 'quadros 0-1 entrada (uma vez), 2-3 em ciclo enquanto abaixada'),
    'rin_dano': (hurt_frames, 12, False, 'quadro 0 branco por 80 ms, depois 1 e 2'),
    'rin_gameover': (gameover_frames, 8, False, 'pega pela Mare; termina em quadro vazio'),
    'rin_poder': (power_frames, 10, False, 'pose de 100 ms ao ativar um poder, por cima da corrida'),
}
