'use strict';

// ===== PODERES =====
function livre(s) {
  return s.mode === 'play' && !s.paused && s.effects.engasgado <= 0;
}

var POWERS = {
  estrondo: {
    nome: 'Estrondo',
    custo: BAL.estrondoCusto,
    canUse: s => livre(s) && !s.rin.onGround && !s.rin.usedBurst && s.eco >= BAL.estrondoCusto,
    activate(s) {
      const r = s.rin;
      r.vy = -760; r.usedBurst = true; r.burst = true; r.inv = Math.max(r.inv, 0.3);
      const R = 130 + (s.speed - BAL.velIni) * 0.3;
      const cx = r.x + r.dashOff + r.w / 2, cy = r.y - r.h / 2;
      s.fx.push({ type: 'ring', x: cx, y: cy, r: 10, max: R, t: 0, life: 0.35 });
      for (const o of s.obs) {
        const ox = o.x + o.w / 2, oy = o.y + o.h / 2;
        if (!o.dead && o.tipo !== 'buraco' && ox > r.x - 10 && Math.hypot(ox - cx, oy - cy) < R + o.w / 2) {
          o.dead = true; s.score += 50; burst(s, ox, oy, '255,150,40', 14);
          if (!o.fly && o.tipo !== 'espinhos' && o.tipo !== 'colosso_pata') {
            s.fx.push({ type: 'sprite_fx', sprite: 'obstaculo_muralha_quebra', x: ox, y: GROUND, t: 0, life: 4 / 20 });
          }
        }
      }
    }
  },
  turbina: {
    nome: 'Turbina',
    custo: BAL.turbinaCusto,
    canUse: s => livre(s) && s.cd.turbina <= 0 && s.effects.atravessa <= 0 && s.eco >= BAL.turbinaCusto,
    activate(s) { s.effects.dash = BAL.turbinaDash; s.cd.turbina = BAL.turbinaCd; }
  },
  turbina_forte: {
    nome: 'Turbina forte',
    custo: BAL.forteCusto,
    canUse: s => livre(s) && s.cd.turbina <= 0 && s.effects.atravessa <= 0 && s.eco >= BAL.forteCusto,
    activate(s) {
      const e = s.effects;
      e.atravessa = BAL.forteDur; e.velocidadeExtra = BAL.forteDur; s.extraMult = BAL.forteMult;
      s.turbinaForteAtivo = true; s.cd.turbina = BAL.turbinaCd;
      texto(s, s.rin.x, s.rin.y - 80, 'TURBINA FORTE!', '255,210,80');
    }
  },
  cupula_instante: {
    nome: 'Cúpula do Instante',
    custo: BAL.cupula_instanteCusto,
    canUse: s => livre(s) && s.effects.escudo <= 0 && s.eco >= BAL.cupula_instanteCusto,
    activate(s) {
      s.effects.escudo = BAL.cupula_instanteDur;
      s.cupulaIntensidade = 1;
      texto(s, s.rin.x, s.rin.y - 80, 'CÚPULA DO INSTANTE!', '120,230,255');
    }
  },
  // Oito Brasas: invencível + mundo x2, depois vida travada em 1%
  oito_brasas: {
    nome: 'Oito Brasas',
    custo: BAL.oito_brasasCusto,
    canUse: s => livre(s) && !s.lockedHP && s.effects.oito_brasas <= 0 && s.eco >= BAL.oito_brasasCusto,
    activate(s) {
      const e = s.effects;
      e.oito_brasas = BAL.oito_brasasDur; e.invencivel = Math.max(e.invencivel, BAL.oito_brasasDur);
      texto(s, s.rin.x, s.rin.y - 80, 'OITO BRASAS!', '255,80,60');
    }
  },
  // Passo-Relâmpago: desvio automático
  passo_relampago: {
    nome: 'Passo-Relâmpago',
    custo: BAL.passo_relampagoCusto,
    canUse: s => livre(s) && s.effects.autoDesvio <= 0 && s.eco >= BAL.passo_relampagoCusto,
    activate(s) {
      s.effects.autoDesvio = BAL.passo_relampagoDur;
      texto(s, s.rin.x, s.rin.y - 105, 'PASSO-RELÂMPAGO!', '120,180,255');
    }
  },
  // Vigília de Ferro: revela obstáculos e atravessa 1
  vigilia_ferro: {
    nome: 'Vigília de Ferro',
    custo: BAL.vigilia_ferroCusto,
    canUse: s => livre(s) && s.effects.revelar <= 0 && s.eco >= BAL.vigilia_ferroCusto,
    activate(s) {
      s.effects.revelar = BAL.vigilia_ferroDur; s.atravessaUm = 1;
      texto(s, s.rin.x, s.rin.y - 80, 'VIGÍLIA DE FERRO', '210,150,255');
    }
  },
  // Prancha d'Água: desliza num jato de água por cima de buracos e espinhos
  prancha_dagua: {
    nome: "Prancha d'Água",
    custo: BAL.prancha_daguaCusto,
    canUse: s => livre(s) && s.effects.prancha_dagua <= 0 && s.eco >= BAL.prancha_daguaCusto,
    activate(s) {
      s.effects.prancha_dagua = BAL.prancha_daguaDur;
      texto(s, s.rin.x, s.rin.y - 80, "PRANCHA D'ÁGUA!", '110,210,255');
    }
  }
};

function usePower(id) {
  const s = state, p = POWERS[id];
  if (!p || !p.canUse(s)) return false;
  s.eco -= p.custo;
  s.rin.powerT = 0;
  p.activate(s);
  if (typeof audio !== 'undefined') audio.playSfx(id);
  if (typeof onPowerUsedColosso === 'function') onPowerUsedColosso(s, id);
  return true;
}

// para o HUD: disponível (sem considerar chão/ar)?
function pronto(s, id) {
  if (!livre(s)) return false;
  if (id === 'estrondo') return s.eco >= BAL.estrondoCusto && !s.rin.usedBurst;
  return POWERS[id].canUse(s);
}
