'use strict';

// ===== PODERES =====
function livre(s) {
  return s.mode === 'play' && !s.paused && s.effects.engasgado <= 0;
}

var POWERS = {
  explosao: {
    nome: 'Explosão',
    custo: BAL.explosaoCusto,
    canUse: s => livre(s) && !s.rin.onGround && !s.rin.usedBurst && s.eco >= BAL.explosaoCusto,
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
        }
      }
    }
  },
  motor: {
    nome: 'Motor',
    custo: BAL.motorCusto,
    canUse: s => livre(s) && s.cd.motor <= 0 && s.effects.atravessa <= 0 && s.eco >= BAL.motorCusto,
    activate(s) { s.effects.dash = BAL.motorDash; s.cd.motor = BAL.motorCd; }
  },
  motorForte: {
    nome: 'Motor forte',
    custo: BAL.forteCusto,
    canUse: s => livre(s) && s.cd.motor <= 0 && s.effects.atravessa <= 0 && s.eco >= BAL.forteCusto,
    activate(s) {
      const e = s.effects;
      e.atravessa = BAL.forteDur; e.velocidadeExtra = BAL.forteDur; s.extraMult = BAL.forteMult;
      s.motorForteAtivo = true; s.cd.motor = BAL.motorCd;
      texto(s, s.rin.x, s.rin.y - 80, 'MOTOR A TODA!', '255,210,80');
    }
  },
  infinito: {
    nome: 'Infinito',
    custo: BAL.infinitoCusto,
    canUse: s => livre(s) && s.effects.escudo <= 0 && s.eco >= BAL.infinitoCusto,
    activate(s) { s.effects.escudo = BAL.infinitoDur; }
  },
  // "Oito Portões" -> Fúria: invencível + mundo x2, depois vida travada em 1%
  furia: {
    nome: 'Fúria',
    custo: BAL.furiaCusto,
    canUse: s => livre(s) && !s.lockedHP && s.effects.furia <= 0 && s.eco >= BAL.furiaCusto,
    activate(s) {
      const e = s.effects;
      e.furia = BAL.furiaDur; e.invencivel = Math.max(e.invencivel, BAL.furiaDur);
      texto(s, s.rin.x, s.rin.y - 80, 'FÚRIA!', '255,80,60');
    }
  },
  // "Godspeed" -> Raio: desvio automático
  raio: {
    nome: 'Raio',
    custo: BAL.raioCusto,
    canUse: s => livre(s) && s.effects.autoDesvio <= 0 && s.eco >= BAL.raioCusto,
    activate(s) {
      s.effects.autoDesvio = BAL.raioDur;
      texto(s, s.rin.x, s.rin.y - 105, 'RAIO!', '120,180,255');
    }
  },
  // "Haki" -> Visão: revela obstáculos e atravessa 1
  visao: {
    nome: 'Visão',
    custo: BAL.visaoCusto,
    canUse: s => livre(s) && s.effects.revelar <= 0 && s.eco >= BAL.visaoCusto,
    activate(s) {
      s.effects.revelar = BAL.visaoDur; s.atravessaUm = 1;
      texto(s, s.rin.x, s.rin.y - 80, 'VISÃO', '210,150,255');
    }
  },
  // Dash d'água: desliza num jato de água por cima de buracos e espinhos
  prancha_dagua: {
    nome: "Dash d'água",
    custo: BAL.prancha_daguaCusto,
    canUse: s => livre(s) && s.effects.prancha_dagua <= 0 && s.eco >= BAL.prancha_daguaCusto,
    activate(s) {
      s.effects.prancha_dagua = BAL.prancha_daguaDur;
      texto(s, s.rin.x, s.rin.y - 80, "DASH D'ÁGUA!", '110,210,255');
    }
  }
};

function usePower(id) {
  const s = state, p = POWERS[id];
  if (!p || !p.canUse(s)) return false;
  s.eco -= p.custo;
  p.activate(s);
  return true;
}

// para o HUD: disponível (sem considerar chão/ar)?
function pronto(s, id) {
  if (!livre(s)) return false;
  if (id === 'explosao') return s.eco >= BAL.explosaoCusto && !s.rin.usedBurst;
  return POWERS[id].canUse(s);
}
