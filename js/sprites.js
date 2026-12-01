'use strict';

// ===== CARREGADOR DE SPRITES (ARTE ORIGINAL V1) =====
// Metadados espelhados de assets/manifest.json (1 pixel de arte = 1 pixel lógico).
// Se alguma imagem falhar ou divergir da folha declarada, o jogo usa o fallback vetorial.
const SPRITE_SPECS = {
  // Rin (32x48, pivô base-centro 16,48)
  rin_correr: { arquivo: 'assets/rin/rin_correr.png', quadro: [32, 48], quadros: 8, fps: 12, loop: true, folha: [256, 48], pivo: [16, 48] },
  rin_parada: { arquivo: 'assets/rin/rin_parada.png', quadro: [32, 48], quadros: 4, fps: 4, loop: true, folha: [128, 48], pivo: [16, 48] },
  rin_pular: { arquivo: 'assets/rin/rin_pular.png', quadro: [32, 48], quadros: 3, fps: 0, loop: false, folha: [96, 48], pivo: [16, 48] },
  rin_aterrissar: { arquivo: 'assets/rin/rin_aterrissar.png', quadro: [32, 48], quadros: 2, fps: 15, loop: false, folha: [64, 48], pivo: [16, 48] },
  rin_abaixar: { arquivo: 'assets/rin/rin_abaixar.png', quadro: [32, 48], quadros: 4, fps: 10, loop: false, folha: [128, 48], pivo: [16, 48] },
  rin_dano: { arquivo: 'assets/rin/rin_dano.png', quadro: [32, 48], quadros: 3, fps: 12, loop: false, folha: [96, 48], pivo: [16, 48] },
  rin_gameover: { arquivo: 'assets/rin/rin_gameover.png', quadro: [32, 48], quadros: 6, fps: 8, loop: false, folha: [192, 48], pivo: [16, 48] },
  rin_poder: { arquivo: 'assets/rin/rin_poder.png', quadro: [32, 48], quadros: 2, fps: 10, loop: false, folha: [64, 48], pivo: [16, 48] },

  // Obstáculos
  obstaculo_muralha: { arquivo: 'assets/obstaculos/obstaculo_muralha.png', quadro: [40, 40], quadros: 1, fps: 0, loop: false, folha: [40, 40], pivo: [20, 40] },
  obstaculo_muralha_quebra: { arquivo: 'assets/obstaculos/obstaculo_muralha_quebra.png', quadro: [64, 56], quadros: 4, fps: 20, loop: false, folha: [256, 56], pivo: [32, 56] },
  obstaculo_carroca: { arquivo: 'assets/obstaculos/obstaculo_carroca.png', quadro: [64, 36], quadros: 2, fps: 6, loop: true, folha: [128, 36], pivo: [32, 36] },
  obstaculo_estacas: { arquivo: 'assets/obstaculos/obstaculo_estacas.png', quadro: [48, 20], quadros: 2, fps: 2, loop: true, folha: [96, 20], pivo: [24, 20] },
  obstaculo_fosso: { arquivo: 'assets/obstaculos/obstaculo_fosso.png', quadro: [64, 66], quadros: 2, fps: 4, loop: true, folha: [128, 66], pivo: [32, 6] },
  obstaculo_viga: { arquivo: 'assets/obstaculos/obstaculo_viga.png', quadro: [72, 72], quadros: 3, fps: 6, loop: true, folha: [216, 72], pivo: [36, 72] },
  obstaculo_mariposa: { arquivo: 'assets/obstaculos/obstaculo_mariposa.png', quadro: [32, 24], quadros: 4, fps: 10, loop: true, folha: [128, 24], pivo: [16, 12] },
  obstaculo_lesma: { arquivo: 'assets/obstaculos/obstaculo_lesma.png', quadro: [32, 16], quadros: 4, fps: 8, loop: true, folha: [128, 16], pivo: [16, 16] },
  obstaculo_sapo: { arquivo: 'assets/obstaculos/obstaculo_sapo.png', quadro: [32, 32], quadros: 6, fps: 10, loop: false, folha: [192, 32], pivo: [16, 32] },

  // Orbes
  orbe_eco: { arquivo: 'assets/orbes/orbe_eco.png', quadro: [20, 20], quadros: 6, fps: 10, loop: true, folha: [120, 20], pivo: [10, 10] },
  orbe_eco_coleta: { arquivo: 'assets/orbes/orbe_eco_coleta.png', quadro: [32, 32], quadros: 4, fps: 20, loop: false, folha: [128, 32], pivo: [16, 16] },

  // Cenário e Maré Sombria
  cenario_ceu: { arquivo: 'assets/cenario/cenario_ceu.png', quadro: [960, 400], quadros: 1, fps: 0, loop: false, folha: [960, 400], pivo: [0, 400], parallax: 0.0, repete_x: false },
  cenario_nuvens: { arquivo: 'assets/cenario/cenario_nuvens.png', quadro: [960, 180], quadros: 1, fps: 0, loop: false, folha: [960, 180], pivo: [0, 180], parallax: 0.05, repete_x: true },
  cenario_muralhas_longe: { arquivo: 'assets/cenario/cenario_muralhas_longe.png', quadro: [960, 200], quadros: 1, fps: 0, loop: false, folha: [960, 200], pivo: [0, 200], parallax: 0.15, repete_x: true },
  cenario_muralhas_perto: { arquivo: 'assets/cenario/cenario_muralhas_perto.png', quadro: [960, 240], quadros: 1, fps: 0, loop: false, folha: [960, 240], pivo: [0, 240], parallax: 0.35, repete_x: true },
  cenario_chao: { arquivo: 'assets/cenario/cenario_chao.png', quadro: [64, 60], quadros: 1, fps: 0, loop: false, folha: [64, 60], pivo: [0, 0], parallax: 1.0, repete_x: true },
  cenario_mare: { arquivo: 'assets/cenario/cenario_mare.png', quadro: [256, 400], quadros: 4, fps: 6, loop: true, folha: [1024, 400], pivo: [0, 400], parallax: null, repete_x: false },

  // Colossos ativos (1 a 3)
  colosso_1_emparedado_parado: { arquivo: 'assets/colossos/colosso_1_emparedado_parado.png', quadro: [192, 160], quadros: 4, fps: 6, loop: true, folha: [768, 160], pivo: [96, 160] },
  colosso_1_emparedado_aviso: { arquivo: 'assets/colossos/colosso_1_emparedado_aviso.png', quadro: [192, 160], quadros: 3, fps: 6, loop: false, folha: [576, 160], pivo: [96, 160] },
  colosso_1_emparedado_dano: { arquivo: 'assets/colossos/colosso_1_emparedado_dano.png', quadro: [192, 160], quadros: 2, fps: 12, loop: false, folha: [384, 160], pivo: [96, 160] },

  colosso_2_arrastao_parado: { arquivo: 'assets/colossos/colosso_2_arrastao_parado.png', quadro: [384, 80], quadros: 4, fps: 6, loop: true, folha: [1536, 80], pivo: [192, 80] },
  colosso_2_arrastao_aviso: { arquivo: 'assets/colossos/colosso_2_arrastao_aviso.png', quadro: [384, 80], quadros: 3, fps: 6, loop: false, folha: [1152, 80], pivo: [192, 80] },
  colosso_2_arrastao_dano: { arquivo: 'assets/colossos/colosso_2_arrastao_dano.png', quadro: [384, 80], quadros: 2, fps: 12, loop: false, folha: [768, 80], pivo: [192, 80] },

  colosso_3_rasga_chao_parado: { arquivo: 'assets/colossos/colosso_3_rasga_chao_parado.png', quadro: [192, 112], quadros: 4, fps: 6, loop: true, folha: [768, 112], pivo: [96, 112] },
  colosso_3_rasga_chao_aviso: { arquivo: 'assets/colossos/colosso_3_rasga_chao_aviso.png', quadro: [192, 112], quadros: 3, fps: 6, loop: false, folha: [576, 112], pivo: [96, 112] },
  colosso_3_rasga_chao_dano: { arquivo: 'assets/colossos/colosso_3_rasga_chao_dano.png', quadro: [192, 112], quadros: 2, fps: 12, loop: false, folha: [384, 112], pivo: [96, 112] },

  // Colossos futuros (4 a 7, pré-carregados e prontos para integração)
  colosso_4_espectro_velado_parado: { arquivo: 'assets/colossos/colosso_4_espectro_velado_parado.png', quadro: [112, 192], quadros: 4, fps: 6, loop: true, folha: [448, 192], pivo: [56, 192] },
  colosso_4_espectro_velado_aviso: { arquivo: 'assets/colossos/colosso_4_espectro_velado_aviso.png', quadro: [112, 192], quadros: 3, fps: 6, loop: false, folha: [336, 192], pivo: [56, 192] },
  colosso_4_espectro_velado_dano: { arquivo: 'assets/colossos/colosso_4_espectro_velado_dano.png', quadro: [112, 192], quadros: 2, fps: 12, loop: false, folha: [224, 192], pivo: [56, 192] },

  colosso_5_tecela_de_agulhas_parado: { arquivo: 'assets/colossos/colosso_5_tecela_de_agulhas_parado.png', quadro: [224, 160], quadros: 4, fps: 6, loop: true, folha: [896, 160], pivo: [112, 160] },
  colosso_5_tecela_de_agulhas_aviso: { arquivo: 'assets/colossos/colosso_5_tecela_de_agulhas_aviso.png', quadro: [224, 160], quadros: 3, fps: 6, loop: false, folha: [672, 160], pivo: [112, 160] },
  colosso_5_tecela_de_agulhas_dano: { arquivo: 'assets/colossos/colosso_5_tecela_de_agulhas_dano.png', quadro: [224, 160], quadros: 2, fps: 12, loop: false, folha: [448, 160], pivo: [112, 160] },

  colosso_6_acorrentado_parado: { arquivo: 'assets/colossos/colosso_6_acorrentado_parado.png', quadro: [256, 192], quadros: 4, fps: 6, loop: true, folha: [1024, 192], pivo: [128, 192] },
  colosso_6_acorrentado_aviso: { arquivo: 'assets/colossos/colosso_6_acorrentado_aviso.png', quadro: [256, 192], quadros: 3, fps: 6, loop: false, folha: [768, 192], pivo: [128, 192] },
  colosso_6_acorrentado_dano: { arquivo: 'assets/colossos/colosso_6_acorrentado_dano.png', quadro: [256, 192], quadros: 2, fps: 12, loop: false, folha: [512, 192], pivo: [128, 192] },
  colosso_6_acorrentado_cadeados: { arquivo: 'assets/colossos/colosso_6_acorrentado_cadeados.png', quadro: [256, 192], quadros: 9, fps: 0, loop: false, folha: [2304, 192], pivo: [128, 192] },

  colosso_7_arremessador_parado: { arquivo: 'assets/colossos/colosso_7_arremessador_parado.png', quadro: [256, 192], quadros: 4, fps: 6, loop: true, folha: [1024, 192], pivo: [128, 192] },
  colosso_7_arremessador_aviso: { arquivo: 'assets/colossos/colosso_7_arremessador_aviso.png', quadro: [256, 192], quadros: 3, fps: 6, loop: false, folha: [768, 192], pivo: [128, 192] },
  colosso_7_arremessador_dano: { arquivo: 'assets/colossos/colosso_7_arremessador_dano.png', quadro: [256, 192], quadros: 2, fps: 12, loop: false, folha: [512, 192], pivo: [128, 192] },
  colosso_7_arremessador_pedra: { arquivo: 'assets/colossos/colosso_7_arremessador_pedra.png', quadro: [24, 24], quadros: 4, fps: 12, loop: true, folha: [96, 24], pivo: [12, 12] },

  // Ícones dos 7 poderes (64x64)
  poder_explosao: { arquivo: 'assets/ui/poderes/poder_explosao.png', quadro: [64, 64], quadros: 1, fps: 0, loop: false, folha: [64, 64], pivo: [32, 32] },
  poder_motor: { arquivo: 'assets/ui/poderes/poder_motor.png', quadro: [64, 64], quadros: 1, fps: 0, loop: false, folha: [64, 64], pivo: [32, 32] },
  poder_dash_agua: { arquivo: 'assets/ui/poderes/poder_dash_agua.png', quadro: [64, 64], quadros: 1, fps: 0, loop: false, folha: [64, 64], pivo: [32, 32] },
  poder_furia: { arquivo: 'assets/ui/poderes/poder_furia.png', quadro: [64, 64], quadros: 1, fps: 0, loop: false, folha: [64, 64], pivo: [32, 32] },
  poder_raio: { arquivo: 'assets/ui/poderes/poder_raio.png', quadro: [64, 64], quadros: 1, fps: 0, loop: false, folha: [64, 64], pivo: [32, 32] },
  poder_visao: { arquivo: 'assets/ui/poderes/poder_visao.png', quadro: [64, 64], quadros: 1, fps: 0, loop: false, folha: [64, 64], pivo: [32, 32] },
  poder_infinito: { arquivo: 'assets/ui/poderes/poder_infinito.png', quadro: [64, 64], quadros: 1, fps: 0, loop: false, folha: [64, 64], pivo: [32, 32] }
};

const POWER_ICON_SPRITE = {
  estrondo: 'poder_explosao',
  turbina: 'poder_motor',
  prancha_dagua: 'poder_dash_agua',
  oito_brasas: 'poder_furia',
  passo_relampago: 'poder_raio',
  vigilia_ferro: 'poder_visao',
  cupula_instante: 'poder_infinito'
};

var SPRITES = (function criarCarregadorSprites() {
  const entries = {};
  const promises = [];

  for (const [key, spec] of Object.entries(SPRITE_SPECS)) {
    const img = new Image();
    const entry = {
      key,
      spec,
      img,
      ready: false,
      status: 'loading',
      naturalWidth: 0,
      naturalHeight: 0
    };
    entries[key] = entry;

    const p = new Promise(resolve => {
      img.onload = () => {
        entry.naturalWidth = img.naturalWidth;
        entry.naturalHeight = img.naturalHeight;
        const [fw, fh] = spec.quadro;
        const [sw, sh] = spec.folha;
        const valido =
          img.naturalWidth === sw &&
          img.naturalHeight === sh &&
          fw * spec.quadros === sw &&
          fh === sh;
        if (valido) {
          entry.ready = true;
          entry.status = 'ok';
        } else {
          entry.ready = false;
          entry.status = 'inconsistent';
        }
        resolve(entry);
      };
      img.onerror = () => {
        entry.ready = false;
        entry.status = 'error';
        resolve(entry);
      };
    });
    promises.push(p);
    img.src = spec.arquivo;
  }

  const allSettled = Promise.all(promises);

  function isReady(key) {
    const e = entries[key];
    return Boolean(e && e.ready);
  }

  function get(key) {
    return entries[key] || null;
  }

  function clampFrame(spec, idx) {
    const n = spec.quadros || 1;
    if (n <= 1) return 0;
    const f = Math.floor(idx);
    if (spec.loop) return ((f % n) + n) % n;
    return Math.max(0, Math.min(n - 1, f));
  }

  function drawFrame(targetCtx, key, frameIdx, x, y, opts) {
    const e = entries[key];
    if (!e || !e.ready) return false;
    const spec = e.spec;
    const [fw, fh] = spec.quadro;
    const [px, py] = spec.pivo;
    const f = clampFrame(spec, frameIdx || 0);
    const sx = f * fw;
    const rx = Math.round(x);
    const ry = Math.round(y);
    const flipX = Boolean(opts && opts.flipX);

    targetCtx.imageSmoothingEnabled = false;
    if (flipX) {
      targetCtx.save();
      targetCtx.translate(rx, ry);
      targetCtx.scale(-1, 1);
      targetCtx.drawImage(e.img, sx, 0, fw, fh, -px, -py, fw, fh);
      targetCtx.restore();
    } else {
      targetCtx.drawImage(e.img, sx, 0, fw, fh, rx - px, ry - py, fw, fh);
    }
    return true;
  }

  function drawSlice(targetCtx, key, frameIdx, srcOffX, srcW, dx, dy) {
    const e = entries[key];
    if (!e || !e.ready) return false;
    const spec = e.spec;
    const [fw, fh] = spec.quadro;
    const f = clampFrame(spec, frameIdx || 0);
    const sx = f * fw + srcOffX;
    targetCtx.imageSmoothingEnabled = false;
    targetCtx.drawImage(e.img, sx, 0, srcW, fh, Math.round(dx), Math.round(dy), srcW, fh);
    return true;
  }

  function getStatus() {
    const list = Object.values(entries);
    const loaded = list.filter(e => e.status === 'ok').length;
    const failed = list.filter(e => e.status === 'error').map(e => e.spec.arquivo);
    const inconsistent = list.filter(e => e.status === 'inconsistent').map(e => ({
      key: e.key,
      arquivo: e.spec.arquivo,
      esperado: e.spec.folha,
      encontrado: [e.naturalWidth, e.naturalHeight]
    }));
    const pending = list.filter(e => e.status === 'loading').length;
    return {
      total: list.length,
      loaded,
      pending,
      failed,
      inconsistent,
      ready: pending === 0 && failed.length === 0 && inconsistent.length === 0,
      items: Object.fromEntries(list.map(e => [e.key, {
        arquivo: e.spec.arquivo,
        status: e.status,
        ready: e.ready,
        naturalWidth: e.naturalWidth,
        naturalHeight: e.naturalHeight,
        folha: e.spec.folha,
        quadro: e.spec.quadro,
        quadros: e.spec.quadros,
        pivo: e.spec.pivo
      }]))
    };
  }

  function whenReady() {
    return allSettled.then(() => getStatus());
  }

  return {
    specs: SPRITE_SPECS,
    powerIcons: POWER_ICON_SPRITE,
    isReady,
    get,
    drawFrame,
    drawSlice,
    getStatus,
    whenReady
  };
})();
