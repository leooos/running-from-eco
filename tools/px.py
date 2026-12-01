"""Utilitarios de pixel art (sem anti-aliasing) para gerar os assets de Rin."""
import math
from PIL import Image, ImageDraw

def hx(h, a=255):
    h = h.lstrip('#')
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)

# ---------------- PALETA ----------------
P = {
    # Rin (15 cores)
    'O': '#1B1626',  # contorno
    'H': '#7A3B2E', 'h': '#4E2420',  # cabelo / sombra
    'S': '#F0B98F', 's': '#C78462',  # pele / sombra
    'R': '#E8503A', 'r': '#A8322F',  # lenco / sombra
    'J': '#F2E6C9', 'j': '#C9B48C',  # jaqueta / sombra
    'C': '#3A4A8C', 'c': '#26305F',  # calca / sombra e botas
    'B': '#B5793E', 'A': '#7A4A25',  # bolsa / alca
    'E': '#5CF2E0',                  # Eco
    'W': '#FFF8E8',                  # carta / brilho
}
MUNDO = {
    'ceu_alto': '#F7C58B', 'ceu_medio': '#F0AE7D', 'ceu_baixo': '#E8946B', 'sol': '#FFE3B0',
    'nuvem': '#FBD6A4', 'nuvem_sombra': '#E9A982',
    'longe_1': '#C99A93', 'longe_2': '#B48B92',
    'muralha': '#8C7B8F', 'muralha_luz': '#A898A8', 'muralha_sombra': '#6E5F73',
    'janela': '#FFD9A0',
    'chao': '#5A4A5E', 'chao_luz': '#74627A', 'chao_sombra': '#3E3245', 'chao_fundo': '#2E2436',
    'madeira': '#7A4A25', 'madeira_luz': '#9A6334', 'madeira_sombra': '#4E2E18',
    'ferro': '#5A4A5E', 'ferro_luz': '#8A7A90',
}
MARE = {'mare': '#2A1F3D', 'mare_clara': '#4B3A6B', 'mare_luz': '#6B5A8A',
        'perigo': '#FF4D6D', 'perigo_luz': '#FFB3C1', 'perigo_escuro': '#B02A4A'}
PODER = {
    'explosao': ['#FF6A2B', '#FFD23F', '#FFFFFF'],
    'motor': ['#8CFF5A', '#2E9E4F', '#9AA7B8'],
    'dash_agua': ['#2F8CF0', '#8FD4FF', '#FFFFFF'],
    'furia': ['#FF3D5A', '#FF9BB0', '#FFFFFF'],
    'raio': ['#FFF36B', '#5A4BFF', '#FFFFFF'],
    'visao': ['#7A3CFF', '#1B1626', '#C9A8FF'],
    'infinito': ['#5CF2E0', '#1B7C86', '#FFFFFF'],
}
UI = {'botao_fundo': '#2A1F3D', 'botao_fundo_luz': '#3A2C52', 'botao_borda': '#1B1626',
      'texto': '#FFF8E8', 'eco_barra': '#5CF2E0', 'eco_barra_fundo': '#1B7C86'}

C = {k: hx(v) for k, v in P.items()}
def col(name):
    if name in C: return C[name]
    for d in (MUNDO, MARE, UI):
        if name in d: return hx(d[name])
    if name.startswith('#'): return hx(name)
    raise KeyError(name)

T = (0, 0, 0, 0)

def new(w, h):
    return Image.new('RGBA', (w, h), T)

def put(im, x, y, c):
    x, y = int(round(x)), int(round(y))
    if 0 <= x < im.width and 0 <= y < im.height:
        im.putpixel((x, y), col(c) if isinstance(c, str) else c)

def get(im, x, y):
    if 0 <= x < im.width and 0 <= y < im.height:
        return im.getpixel((x, y))
    return T

def rect(im, x0, y0, x1, y1, c):
    for y in range(int(y0), int(y1) + 1):
        for x in range(int(x0), int(x1) + 1):
            put(im, x, y, c)

def stamp(im, x, y, w, c):
    o = (w - 1) // 2
    for dy in range(w):
        for dx in range(w):
            if w >= 4 and (dx in (0, w - 1)) and (dy in (0, w - 1)):
                continue  # cantos arredondados
            if w >= 5 and (dx - (w - 1) / 2) ** 2 + (dy - (w - 1) / 2) ** 2 > (w / 2) ** 2:
                continue
            put(im, x - o + dx, y - o + dy, c)

def line(im, x0, y0, x1, y1, c, w=1):
    x0, y0, x1, y1 = [int(round(v)) for v in (x0, y0, x1, y1)]
    dx, dy = abs(x1 - x0), -abs(y1 - y0)
    sx, sy = (1 if x0 < x1 else -1), (1 if y0 < y1 else -1)
    err = dx + dy
    while True:
        stamp(im, x0, y0, w, c)
        if x0 == x1 and y0 == y1: break
        e2 = 2 * err
        if e2 >= dy: err += dy; x0 += sx
        if e2 <= dx: err += dx; y0 += sy

def poly(im, pts, c):
    d = ImageDraw.Draw(im)
    d.polygon([(round(x), round(y)) for x, y in pts], fill=col(c) if isinstance(c, str) else c)

def ellipse(im, x0, y0, x1, y1, c):
    d = ImageDraw.Draw(im)
    d.ellipse([round(x0), round(y0), round(x1), round(y1)], fill=col(c) if isinstance(c, str) else c)

def disc(im, cx, cy, r, c):
    for y in range(int(cy - r - 1), int(cy + r + 2)):
        for x in range(int(cx - r - 1), int(cx + r + 2)):
            if (x - cx) ** 2 + (y - cy) ** 2 <= r * r + 0.3:
                put(im, x, y, c)

def opaque(im, x, y):
    return get(im, x, y)[3] > 0

def outline(im, c='O', diag=False):
    """Contorno de 1 px por fora da forma."""
    import numpy as np
    a = np.array(im)
    m = a[:, :, 3] > 0
    if not m.any():
        return im.copy()
    n = np.zeros_like(m)
    n[1:, :] |= m[:-1, :]; n[:-1, :] |= m[1:, :]; n[:, 1:] |= m[:, :-1]; n[:, :-1] |= m[:, 1:]
    if diag:
        n[1:, 1:] |= m[:-1, :-1]; n[:-1, :-1] |= m[1:, 1:]; n[1:, :-1] |= m[:-1, 1:]; n[:-1, 1:] |= m[1:, :-1]
    edge = n & ~m
    cc = col(c) if isinstance(c, str) else c
    a[edge] = cc
    return Image.fromarray(a, 'RGBA')

def comp(dst, src, x=0, y=0):
    dst.alpha_composite(src, (int(x), int(y)))

def recolor(im, mapping):
    out = im.copy(); p = out.load()
    for y in range(im.height):
        for x in range(im.width):
            v = p[x, y]
            if v[3] == 0: continue
            k = '#%02X%02X%02X' % v[:3]
            if k in mapping: p[x, y] = hx(mapping[k])
    return out

def fill_all(im, c):
    out = im.copy(); p = out.load(); cc = col(c)
    for y in range(im.height):
        for x in range(im.width):
            if p[x, y][3] > 0: p[x, y] = cc
    return out

def silhouette(im, fillc, linec):
    """Pinta tudo de fillc, e as bordas internas/externas (pixels de contorno) de linec."""
    out = im.copy(); p = out.load(); oc = hx(P['O']); f = col(fillc); l = col(linec)
    for y in range(im.height):
        for x in range(im.width):
            v = p[x, y]
            if v[3] == 0: continue
            p[x, y] = l if v == oc else f
    return out

def bayer(x, y):
    m = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
    return (m[y % 4][x % 4] + 0.5) / 16.0

def checker(x, y):
    return (x + y) % 2 == 0

def hash01(x, y, s=0):
    n = (x * 374761393 + y * 668265263 + s * 2147483647) & 0xFFFFFFFF
    n = (n ^ (n >> 13)) * 1274126177 & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFF) / 65535.0

def strip(frames):
    w, h = frames[0].size
    out = new(w * len(frames), h)
    for i, f in enumerate(frames):
        assert f.size == (w, h), (f.size, (w, h))
        out.alpha_composite(f, (i * w, 0))
    return out

def scale(im, k):
    return im.resize((im.width * k, im.height * k), Image.NEAREST)

def flip(im):
    return im.transpose(Image.FLIP_LEFT_RIGHT)
