"""Gera todos os assets de arte de Rin, a Mensageira, o manifest.json e as pranchas de previa.
Uso: python3 tools/gerar_arte.py   (a partir da raiz do pacote)"""
import json, os, sys, math
sys.path.insert(0, os.path.dirname(__file__))
from px import *
import rin, obstaculos, cenario, colossos, icones
from PIL import ImageFont, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
A = os.path.join(ROOT, 'assets'); PV = os.path.join(ROOT, 'preview')
MAN = []
SHEETS = {}

ACENTOS = [('apice', 'ápice'), ('Mare', 'Maré'), ("d'agua", "d'água"), ('Explosao', 'Explosão'), ('Furia', 'Fúria'),
           ('Visao', 'Visão'), ('nao', 'não'), ('ultimo', 'último'), ('pulo longo', 'pulo longo'), ('Ex.:', 'Ex.:'),
           ('icone', 'ícone'), ('botao', 'botão'), ('quadro vazio', 'quadro vazio'), ('balanca', 'balança'),
           ('coletavel', 'coletável'), ('telegrafia', 'telegrafia'), ('rachadura', 'rachadura'), ('borda esquerda', 'borda esquerda'),
           ('conteudo', 'conteúdo'), ('escala inteira', 'escala inteira'), ('chao', 'chão'), ('quadros fixos', 'quadros fixos')]
def acento(t):
    for a, b in ACENTOS: t = t.replace(a, b)
    return t

def save(rel, frames, fps, loop, pivo, colisao=None, uso='', extra=None):
    uso = acento(uso)
    if extra and 'poder' in extra: extra = dict(extra, poder=acento(extra['poder']))
    path = os.path.join(A, rel + '.png')
    os.makedirs(os.path.dirname(path), exist_ok=True)
    sh = strip(frames) if len(frames) > 1 else frames[0]
    sh.save(path, optimize=True)
    w, h = frames[0].size
    loop = loop and len(frames) > 1
    e = {'arquivo': 'assets/' + rel + '.png', 'quadro': [w, h], 'quadros': len(frames), 'fps': fps,
         'loop': loop, 'folha': [sh.width, sh.height], 'pivo': list(pivo), 'uso': uso, 'fps_obs': 'fps 0 = quadro fixo ou escolhido pelo estado do jogo'} if fps == 0 else {'arquivo': 'assets/' + rel + '.png', 'quadro': [w, h], 'quadros': len(frames), 'fps': fps, 'loop': loop, 'folha': [sh.width, sh.height], 'pivo': list(pivo), 'uso': uso}
    if colisao: e['colisao'] = colisao
    if extra: e.update(extra)
    MAN.append(e); SHEETS[rel] = frames
    return e

def bbox_union(frames):
    xs0, ys0, xs1, ys1 = 999, 999, -1, -1
    for f in frames:
        b = f.getbbox()
        if b: xs0, ys0, xs1, ys1 = min(xs0, b[0]), min(ys0, b[1]), max(xs1, b[2]), max(ys1, b[3])
    return xs0, ys0, xs1, ys1

# ---------------- Rin ----------------
RIN_HIT = {
    'rin_correr': [11, 8, 14, 38], 'rin_parada': [11, 8, 14, 38], 'rin_pular': [11, 6, 14, 36],
    'rin_aterrissar': [11, 10, 14, 36], 'rin_abaixar': [8, 27, 20, 20], 'rin_dano': [11, 8, 14, 38],
    'rin_gameover': None, 'rin_poder': [11, 8, 14, 38],
}
for name, (fn, fps, loop, uso) in rin.ANIMS.items():
    fr = fn()
    save('rin/' + name, fr, fps, loop, (16, 48), RIN_HIT[name], uso)

# ---------------- Obstaculos e orbes ----------------
OBS_META = {
    'obstaculos/obstaculo_muralha': ((20, 40), [4, 6, 32, 34], True),
    'obstaculos/obstaculo_muralha_quebra': ((32, 56), None, False),
    'obstaculos/obstaculo_carroca': ((32, 36), [4, 8, 58, 28], True),
    'obstaculos/obstaculo_estacas': ((24, 20), [3, 6, 42, 14], True),
    'obstaculos/obstaculo_fosso': ((32, 6), [12, 6, 40, 60], True),
    'obstaculos/obstaculo_viga': ((36, 72), [0, 26, 62, 10], True),
    'obstaculos/obstaculo_mariposa': ((16, 12), [6, 6, 20, 12], True),
    'obstaculos/obstaculo_lesma': ((16, 16), [3, 6, 26, 10], True),
    'obstaculos/obstaculo_sapo': ((16, 32), [7, 14, 18, 16], False),
    'orbes/orbe_eco': ((10, 10), [2, 2, 16, 16], True),
    'orbes/orbe_eco_coleta': ((16, 16), None, False),
}
for rel, (fn, fps, uso) in obstaculos.OBST.items():
    piv, hit, loop = OBS_META[rel]
    save(rel, fn(), fps, loop, piv, hit, uso)

# ---------------- Cenario ----------------
for rel, (fn, fps, vel, uso) in cenario.CEN.items():
    fr = fn()
    w, h = fr[0].size
    save(rel, fr, fps, fps > 0, (0, h) if 'chao' not in rel else (0, 0), None, uso,
         {'parallax': vel, 'repete_x': 'mare' not in rel and 'ceu' not in rel})

# ---------------- Colossos ----------------
WEAK = {
    'colosso_1_emparedado': [[87, 99, 19, 19]],
    'colosso_2_arrastao': [[364, 16, 13, 17]],
    'colosso_3_rasga_chao': [[55, 66, 19, 18]],
    'colosso_4_espectro_velado': [[47, 17, 19, 25]],
    'colosso_5_tecela_de_agulhas': [[103, 71, 19, 21]],
    'colosso_6_acorrentado': [[lx - 4, ly - 8, 15, 18] for (lx, ly) in [(70, 96), (100, 80), (150, 82), (182, 98), (60, 140), (110, 124), (150, 130), (196, 142)]],
    'colosso_7_arremessador': [[124, 118, 37, 29]],
}
CFPS = {'parado': 6, 'aviso': 6, 'dano': 12}
CUSO = {'parado': 'ciclo; ponto fraco pulsa', 'aviso': 'telegrafia do ataque (0,4 a 0,8 s): tocar uma vez e segurar o ultimo quadro',
        'dano': 'quadro 0 branco (1 quadro), quadro 1 recuo com rachadura'}
allc = colossos.all_colossos()
for name, fn, w, h, power, rec, cr in colossos.COLOSSOS:
    d = allc[name]
    for st in ('parado', 'aviso', 'dano'):
        save('colossos/' + name + '_' + st, d[st], CFPS[st], st == 'parado', (w // 2, h), None,
             CUSO[st] + '; cai com ' + power, {'ponto_fraco': WEAK[name], 'poder': power})
save('colossos/colosso_6_acorrentado_cadeados', allc['colosso_6_acorrentado']['cadeados'], 0, False, (128, 192), None,
     'quadro N = N cadeados quebrados (0 a 8); usar como estado, nao como animacao', {'ponto_fraco': WEAK['colosso_6_acorrentado'], 'poder': 'Furia'})
save('colossos/colosso_7_arremessador_pedra', colossos.pedra_frames(), 12, True, (12, 12), [4, 4, 16, 16],
     'pedregulho (escombro de Aureana) arremessado; gira em voo', {'poder': 'Infinito'})

# ---------------- Icones ----------------
for rel, fn in icones.ICONES.items():
    save(rel, [fn()], 0, False, (32, 32), None, 'botao de toque do poder (64x64, desenhar em escala inteira)')
apps = icones.app_icons()
for rel in ('icones/app_icone_192', 'icones/app_icone_512'):
    save(rel, [apps[rel].convert('RGB').convert('RGBA')], 0, False, (0, 0), None, 'icone do PWA, fundo opaco (any e maskable: conteudo no centro 80%)')
# tambem como RGB puro (sem canal alfa), para o manifest do PWA
for rel in ('icones/app_icone_192', 'icones/app_icone_512'):
    apps[rel].convert('RGB').save(os.path.join(A, rel + '.png'), optimize=True)

with open(os.path.join(A, 'manifest.json'), 'w', encoding='utf-8') as fh:
    json.dump({'jogo': 'Rin, a Mensageira', 'versao_arte': '1.0-proposta', 'resolucao_logica': [960, 400], 'chao_y': 340,
               'escala': '1 pixel de arte = 1 pixel lógico; ampliar só por inteiros e com imageSmoothingEnabled=false',
               'layout': 'cada PNG é uma faixa horizontal: quadro i em x = i * largura_do_quadro, y = 0',
               'pivo': 'ponto do quadro que fica na posição do objeto (x, y). Ex.: Rin desenhada em (x - 16, y - 48) com y = chão',
               'colisao': '[x, y, largura, altura] em coordenadas do quadro; sugestão, menor que o desenho', 'status': 'proposta aguardando aprovação do Leonardo',
               'arquivos': MAN}, fh, ensure_ascii=False, indent=1)

# ================= PREVIAS =================
os.makedirs(PV, exist_ok=True)
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def font(s): return ImageFont.truetype(FONT, s)
BGN = hx('#3B3347'); LBL = (255, 248, 232, 255)

def checker_bg(w, h, a='#4A4057', b='#423A4F', cell=8):
    im = Image.new('RGBA', (w, h), hx(a)); d = ImageDraw.Draw(im)
    for y in range(0, h, cell):
        for x in range(0, w, cell):
            if (x // cell + y // cell) % 2: d.rectangle([x, y, x + cell - 1, y + cell - 1], fill=hx(b))
    return im

def board(rows, k, title, gap=10, pad=16):
    """rows: lista de (rotulo, [quadros]). Amplia k vezes com NEAREST."""
    lab_h = 22
    width = max(sum(f.width * k + 4 for f in fr) for _, fr in rows) + pad * 2
    width = max(width, 700)
    height = 50 + sum(lab_h + max(f.height for f in fr) * k + gap for _, fr in rows) + pad
    im = Image.new('RGBA', (width, height), BGN); d = ImageDraw.Draw(im)
    d.text((pad, 12), title, font=font(20), fill=LBL)
    y = 50
    for lab, fr in rows:
        d.text((pad, y), lab, font=font(14), fill=(201, 180, 140, 255))
        y += lab_h
        x = pad
        hh = max(f.height for f in fr) * k
        for f in fr:
            bg = checker_bg(f.width * k, hh)
            im.alpha_composite(bg, (x, y))
            im.alpha_composite(scale(f, k), (x, y + hh - f.height * k))
            x += f.width * k + 4
        y += hh + gap
    return im

def lab(e):
    n = e['arquivo'].split('/')[-1]
    return f"{n}  |  {e['quadro'][0]}x{e['quadro'][1]}  |  {e['quadros']} quadro(s)  |  {e['fps']} fps"

def man(rel):
    return next(e for e in MAN if e['arquivo'] == 'assets/' + rel + '.png')

rows = [(lab(man('rin/' + n)), SHEETS['rin/' + n]) for n in rin.ANIMS]
board(rows, 4, 'Rin: todas as animações (ampliado 4x)').save(os.path.join(PV, 'rin_folha_4x.png'))

rows = [(lab(man(r)), SHEETS[r]) for r in obstaculos.OBST]
board(rows, 4, 'Obstáculos e orbes de Eco (ampliado 4x)').save(os.path.join(PV, 'obstaculos_orbes_4x.png'))

rows = []
for name, *_ in colossos.COLOSSOS:
    fr = [SHEETS['colossos/' + name + '_parado'][0], SHEETS['colossos/' + name + '_aviso'][-1], SHEETS['colossos/' + name + '_dano'][1]]
    rows.append((name + '  |  parado, aviso (último quadro), dano  |  quadro ' + 'x'.join(map(str, fr[0].size)), fr))
rows.append(('colosso_6_acorrentado_cadeados: 0, 4 e 8 cadeados quebrados', [SHEETS['colossos/colosso_6_acorrentado_cadeados'][i] for i in (0, 4, 8)]))
rows.append(('colosso_7_arremessador_pedra', SHEETS['colossos/colosso_7_arremessador_pedra']))
board(rows, 3, 'Os 7 colossos da Maré, na ordem de aparição (ampliado 3x)').save(os.path.join(PV, 'colossos_3x.png'))
# colossos ao lado da Rin, em escala de jogo
sc = Image.new("RGBA", (1800, 240), hx('#E8946B'))
x = 10
rr = SHEETS['rin/rin_correr'][0]
for name, fn, w, h, *_ in colossos.COLOSSOS:
    f = SHEETS['colossos/' + name + '_parado'][0]
    if w > 300: f = f.crop((180, 0, 384, 80)); w = 204
    sc.alpha_composite(f, (x, 230 - f.height)); x += f.width + 6
sc.alpha_composite(rr, (x, 230 - 48))
sc = sc.crop((0, 0, x + 40, 240))
scale(sc, 2).save(os.path.join(PV, 'colossos_escala_jogo_2x.png'))

ic = [SHEETS[r][0] for r in icones.ICONES]
im = Image.new('RGBA', (7 * 64 * 4 + 6 * 12 + 32, 64 * 4 + 60), BGN); d = ImageDraw.Draw(im)
d.text((16, 10), 'Botões de poder 64x64 (ampliado 4x): Explosão, Motor, Dash d\'água, Fúria, Raio, Visão, Infinito', font=font(18), fill=LBL)
for i, f in enumerate(ic): im.alpha_composite(scale(f, 4), (16 + i * (256 + 12), 44))
im.save(os.path.join(PV, 'icones_poderes_4x.png'))
a512 = Image.open(os.path.join(A, 'icones/app_icone_512.png')).convert('RGBA')
a192 = Image.open(os.path.join(A, 'icones/app_icone_192.png')).convert('RGBA')
im = Image.new('RGBA', (512 + 192 + 64 + 48 + 64, 560), BGN); d = ImageDraw.Draw(im)
d.text((16, 10), 'Ícone do app: 512, 192 e 48 px (tamanho real)', font=font(18), fill=LBL)
im.alpha_composite(a512, (16, 40)); im.alpha_composite(a192, (16 + 512 + 24, 40))
im.alpha_composite(a192.resize((48, 48), Image.NEAREST), (16 + 512 + 24 + 192 + 24, 40))
im.save(os.path.join(PV, 'icone_app.png'))

# ---------- cena montada 960x400 ----------
def cena(t=0, rin_frame=0, mare_x=-70, with_rin=True):
    bg = SHEETS['cenario/cenario_ceu'][0].copy()
    def layer(rel, speed, y):
        L = SHEETS[rel][0]
        off = int(t * speed) % L.width
        for x in (-off, -off + L.width):
            bg.alpha_composite(L, (x, y)) if x > -L.width else None
    def tile(rel, speed, y):
        L = SHEETS[rel][0]
        off = int(t * speed) % L.width
        x = -off
        while x < 960:
            if x + L.width > 0: bg.alpha_composite(L, (max(x, 0), y), (max(0, -x), 0))
            x += L.width
    tile('cenario/cenario_nuvens', 0.05, 20)
    tile('cenario/cenario_muralhas_longe', 0.15, 340 - 200)
    tile('cenario/cenario_muralhas_perto', 0.35, 340 - 240)
    tile('cenario/cenario_chao', 1.0, 340)
    o = SHEETS['obstaculos/obstaculo_carroca'][0]; bg.alpha_composite(o, (int(600 - t) % 1100, 340 - 36 + 1)) if int(600 - t) % 1100 < 900 else None
    m = SHEETS['obstaculos/obstaculo_mariposa'][rin_frame % 4]; bg.alpha_composite(m, (int(820 - t * 1.0) % 1100, 340 - 48))
    orb = SHEETS['orbes/orbe_eco'][rin_frame % 6]
    for k in range(3): bg.alpha_composite(orb, (420 + k * 30, 340 - 120 - (k % 2) * 8))
    if with_rin:
        r = SHEETS['rin/rin_correr'][rin_frame % 8]; bg.alpha_composite(r, (240 - 16, 340 - 48))
    mf = SHEETS['cenario/cenario_mare'][rin_frame // 2 % 4]
    bg.alpha_composite(mf.crop((max(0, -mare_x), 0, mf.width, 400)), (max(0, mare_x), 0))
    return bg

c = cena(0, 0)
c.save(os.path.join(PV, 'cena_960x400_1x.png'))
scale(c, 2).save(os.path.join(PV, 'cena_960x400_2x.png'))

# ---------- GIFs ----------
def gif(frames, path, k, ms, bgc='#C9B9C6'):
    rgb = []
    for f in frames:
        b = Image.new('RGBA', f.size, hx(bgc)); b.alpha_composite(f)
        rgb.append(scale(b, k).convert('RGB'))
    # paleta unica para todos os quadros (sem tremedeira de cor)
    tira = Image.new('RGB', (rgb[0].width, rgb[0].height * len(rgb)))
    for i, f in enumerate(rgb): tira.paste(f, (0, i * f.height))
    pal = tira.quantize(colors=255, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    out = [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in rgb]
    out[0].save(path, save_all=True, append_images=out[1:], duration=ms, loop=0, optimize=False)
gif(SHEETS['rin/rin_correr'], os.path.join(PV, 'rin_correr_4x.gif'), 4, 83)
# GIF da cena correndo (reduzido para 1x, com parallax)
frs = []
for i in range(24):
    frs.append(cena(t=i * 12, rin_frame=i))
gif(frs, os.path.join(PV, 'cena_parallax_1x.gif'), 1, 83)
# ---------- docs/arte.md a partir do modelo ----------
def tabela():
    linhas = ['| Arquivo | Quadro (px) | Quadros | fps | Loop | Pivô | Colisão sugerida |', '| --- | --- | ---: | ---: | --- | --- | --- |']
    for e in MAN:
        fps = str(e['fps']) if e['fps'] else 'fixo'
        col_ = ', '.join(map(str, e['colisao'])) if e.get('colisao') else '-'
        if e.get('ponto_fraco'): col_ = 'ponto fraco: ' + ('; '.join(', '.join(map(str, p)) for p in e['ponto_fraco'][:2]) + (' ...' if len(e['ponto_fraco']) > 2 else ''))
        linhas.append(f"| `{e['arquivo']}` | {e['quadro'][0]}x{e['quadro'][1]} | {e['quadros']} | {fps} | {'sim' if e['loop'] else 'não'} | {e['pivo'][0]}, {e['pivo'][1]} | {col_} |")
    return '\n'.join(linhas)
modelo = open(os.path.join(os.path.dirname(__file__), 'arte_modelo.md'), encoding='utf-8').read()
os.makedirs(os.path.join(ROOT, 'docs'), exist_ok=True)
open(os.path.join(ROOT, 'docs', 'arte.md'), 'w', encoding='utf-8').write(modelo.replace('{{TABELA}}', tabela()).replace('{{N}}', str(len(MAN))))
print('ok', len(MAN), 'arquivos')
