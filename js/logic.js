'use strict';

// ===== ESTADO, UTILITÁRIOS E LÓGICA =====
let best = +localStorage.getItem('rin_best') || 0;
var state;

function reset() {
  state = {
    mode: 'play', paused: false, t: 0, speed: BAL.velIni, score: 0, bg: 0, next: 0,
    eco: 40, hp: HP_MAX, overT: 0,
    // vida travada em 1% (após as Oito Brasas): sem regen, próximo golpe é fatal
    lockedHP: false, lockT: 0, lockOrbs: 0,
    // efeitos temporários: tempo restante em segundos (0 = inativo)
    effects: {
      invencivel: 0, atravessa: 0, escudo: 0, engasgado: 0, velocidadeExtra: 0, dash: 0,
      oito_brasas: 0, autoDesvio: 0, revelar: 0, prancha_dagua: 0
    },
    extraMult: 1,              // multiplicador da Turbina forte (velocidadeExtra)
    cupulaIntensidade: 0,      // 0 = normal, 1 = desaceleração plena da Cúpula do Instante
    turbinaForteAtivo: false,  // quando 'atravessa' terminar, engasga
    atravessaUm: 0,            // cargas de "atravessar 1 obstáculo" (Vigília de Ferro)
    autoDuck: false,           // abaixar automático do Passo-Relâmpago
    cd: { turbina: 0 },
    turbinaHold: null,
    colosso: null,
    proximoColossoScore: BAL.colossoDistIni,
    colossoIdx: 0,
    colossosDerrotados: 0,
    bannerColosso: null,
    rin: {
      x: 120, y: GROUND, vy: 0, w: 34, h: 56, duck: false, onGround: true,
      usedBurst: false, burst: false, inv: 0, dashOff: 0,
      runPhase: 0, duckT: 0, landT: -1, hurtT: -1, powerT: -1
    },
    obs: [], orbs: [], fx: []
  };
  if (typeof audio !== 'undefined') audio.stopMusic();
}

function overlap(ax, ay, aw, ah, bx, by, bw, bh, pad) {
  return ax < bx + bw + pad && ax + aw + pad > bx && ay < by + bh + pad && ay + ah + pad > by;
}

function burst(s, x, y, cor, n) {
  for (let i = 0; i < n; i++) {
    s.fx.push({ type: 'p', x, y, vx: (Math.random() - .3) * 520, vy: (Math.random() - .7) * 520, t: 0, life: .6, cor });
  }
}

function texto(s, x, y, txt, cor) {
  s.fx.push({ type: 'txt', x, y, txt, cor: cor || '120,255,255', t: 0, life: .9 });
}

function addEco(s, v) {
  s.eco = Math.min(ECO_MAX, s.eco + v);
}

function cupulaSuave(s) {
  const k = Math.max(0, Math.min(1, s.cupulaIntensidade || 0));
  return k * k * (3 - 2 * k);
}

function worldMult(s) {
  const e = s.effects;
  let m = 1;
  if (e.velocidadeExtra > 0) m = Math.max(m, s.extraMult);
  if (e.oito_brasas > 0) m = Math.max(m, BAL.oito_brasasMult);
  if (e.dash > 0) m *= BAL.dashMult;
  const k = cupulaSuave(s);
  if (k > 0) m *= 1 - (1 - BAL.cupula_instanteMult) * k;
  return m;
}

function cupulaFatorLocal(s, cx, cy) {
  const k = cupulaSuave(s);
  if (k <= 0) return 1;
  const r = s.rin;
  const rinCx = r.x + r.dashOff + r.w / 2;
  const rinCy = r.y - r.h / 2;
  const d = Math.hypot(cx - rinCx, cy - rinCy);
  const raio = BAL.cupula_instanteRaio;
  if (d >= raio) return 1;
  // Núcleo estável até 55% do raio e transição suave até a borda da cúpula
  const t = Math.max(0, Math.min(1, (raio - d) / (raio * 0.45)));
  const peso = t * t * (3 - 2 * t);
  const alvoEntidade = BAL.cupula_instanteMult + (BAL.cupula_instantePertoMult - BAL.cupula_instanteMult) * peso;
  const fatorMundo = 1 - (1 - BAL.cupula_instanteMult) * k;
  const fatorEntidade = 1 - (1 - alvoEntidade) * k;
  return fatorEntidade / fatorMundo;
}

function spawn(s) {
  const roll = Math.random();
  if (s.score > 150 && roll < 0.28) {
    const visual = Math.random() < 0.6 ? 'mariposa' : 'viga';
    s.obs.push({ x: SPAWN_X, y: GROUND - 76, w: 44, h: 36, fly: true, visual, animOff: Math.random() * 2 }); // voador: abaixe
  } else if (roll >= 0.28 && roll < 0.46) {
    const w = 56 + Math.random() * 28;
    s.obs.push({ x: SPAWN_X, y: GROUND - 8, w, h: H - GROUND + 8, tipo: 'buraco', animOff: Math.random() * 2 }); // buraco: pule ou Prancha d'Água
  } else if (roll >= 0.46 && roll < 0.64) {
    const w = 52 + Math.random() * 28;
    s.obs.push({ x: SPAWN_X, y: GROUND - 22, w, h: 22, tipo: 'espinhos', animOff: Math.random() * 2 }); // espinhos: pule ou Prancha d'Água
  } else {
    const h = 36 + Math.random() * 34, w = 26 + Math.random() * 26;
    let visual;
    if (w >= 44 && h <= 48) visual = 'carroca';
    else if (h <= 46) {
      const rVar = Math.random();
      visual = rVar < 0.34 ? 'lesma' : rVar < 0.68 ? 'sapo' : 'muralha';
    } else {
      visual = Math.random() < 0.72 ? 'muralha' : 'carroca';
    }
    s.obs.push({ x: SPAWN_X, y: GROUND - h, w, h, visual, animOff: Math.random() * 2 });
  }
  if (Math.random() < 0.45) {
    s.orbs.push({ x: SPAWN_X + 160 + Math.random() * 120, y: GROUND - 110 - Math.random() * 70 });
  }
  s.next = s.speed * (0.75 + Math.random() * 0.7) + 160;
}

function gameOver(s) {
  s.mode = 'over'; s.overT = 0; s.hp = 0; s.turbinaHold = null;
  const sc = Math.floor(s.score);
  if (sc > best) { best = sc; localStorage.setItem('rin_best', best); }
  if (typeof audio !== 'undefined') {
    audio.stopMusic();
    audio.playStinger('game_over');
  }
}

function dano(s, o) {
  const r = s.rin;
  const dmg = o.dano || BAL.dano;
  if (o.tipo === 'buraco') o.passed = true;
  else o.dead = true;
  burst(s, o.x + o.w / 2, o.tipo === 'buraco' ? GROUND : o.y + o.h / 2, '200,80,255', 12);
  if (s.lockedHP) s.hp = 0; else s.hp -= dmg;
  if (s.hp <= 0) { gameOver(s); return; }
  r.inv = BAL.invulDano;
  r.hurtT = 0;
  texto(s, r.x, r.y - r.h - 20, '-' + dmg, '255,90,90');
  if (typeof audio !== 'undefined') audio.playStinger('dano');
}

function destravar(s) {
  s.lockedHP = false; s.hp = Math.max(s.hp, BAL.destravaVida);
  texto(s, s.rin.x, s.rin.y - 90, 'RECUPERADA!', '120,255,140');
  if (typeof audio !== 'undefined') audio.playStinger('destrave');
}

function tickEffects(s, dt) {
  const e = s.effects;
  const tinhaAtravessa = e.atravessa > 0, tinhaOitoBrasas = e.oito_brasas > 0, tinhaVigilia = e.revelar > 0;
  for (const k in e) if (e[k] > 0) e[k] = Math.max(0, e[k] - dt);
  if (e.velocidadeExtra <= 0) s.extraMult = 1;
  if (tinhaAtravessa && e.atravessa <= 0 && s.turbinaForteAtivo) {
    s.turbinaForteAtivo = false; e.engasgado = BAL.engasgo; s.turbinaHold = null;
    texto(s, s.rin.x, s.rin.y - 90, 'ENGASGOU!', '200,200,200');
    if (typeof audio !== 'undefined') audio.playStinger('engasgo');
  }
  if (tinhaOitoBrasas && e.oito_brasas <= 0) {
    s.hp = 1; s.lockedHP = true; s.lockT = 0; s.lockOrbs = 0;
    texto(s, s.rin.x, s.rin.y - 90, 'EXAUSTA! 1%', '255,90,90');
  }
  if (tinhaVigilia && e.revelar <= 0) s.atravessaUm = 0;
  if (e.autoDesvio <= 0) s.autoDuck = false;
  const alvoCupula = e.escudo <= 0 ? 0 : Math.min(1, e.escudo / BAL.cupula_instanteSaida);
  if (alvoCupula > s.cupulaIntensidade) {
    s.cupulaIntensidade = Math.min(alvoCupula, s.cupulaIntensidade + dt / BAL.cupula_instanteEntrada);
  } else if (alvoCupula < s.cupulaIntensidade) {
    s.cupulaIntensidade = Math.max(alvoCupula, s.cupulaIntensidade - dt / BAL.cupula_instanteSaida);
  }
  if (alvoCupula === 0 && s.cupulaIntensidade < 1e-5) s.cupulaIntensidade = 0;
  if (s.cd.turbina > 0) s.cd.turbina = Math.max(0, s.cd.turbina - dt);
}

// Passo-Relâmpago: escolhe o próximo obstáculo e antecipa pela velocidade do mundo
function autoDesvio(s, ws) {
  const r = s.rin, rx = r.x + r.dashOff;
  let alvo = null;
  for (const o of s.obs) {
    if (o.dead || o.ghost || o.x + o.w < rx) continue;
    if (!alvo || o.x < alvo.x) alvo = o;
  }
  s.autoDuck = false;
  if (!alvo) return;
  const velAlvo = ws * cupulaFatorLocal(s, alvo.x + alvo.w / 2, alvo.y + alvo.h / 2);
  const tc = (alvo.x - (rx + r.w)) / velAlvo; // segundos até encostar
  if (alvo.fly) {
    if (tc < BAL.passo_relampagoAbaixa) s.autoDuck = true;
  } else if (r.onGround && tc < BAL.passo_relampagoAntecipa && tc > -0.05) {
    r.vy = JUMP_V; r.onGround = false;
    s.fx.push({ type: 'bolt', x: rx + r.w / 2, y: r.y - r.h / 2, t: 0, life: .25 });
    if (typeof audio !== 'undefined') audio.playSfx('pulo');
  }
}

function updateFx(s, dt) {
  for (const f of s.fx) {
    f.t += dt;
    if (f.type === 'ring') f.r = 10 + (f.max - 10) * Math.min(1, f.t / f.life);
    else if (f.type === 'p') { f.x += f.vx * dt; f.vy += 1200 * dt; f.y += f.vy * dt; }
    else if (f.type === 'smoke') { f.x += f.vx * dt; f.y += f.vy * dt; }
    else if (f.type === 'txt') f.y -= 40 * dt;
  }
  s.fx = s.fx.filter(f => f.t < f.life);
}

function update(dt) {
  const s = state;
  if (s.mode !== 'play' || s.paused) {
    if (s.mode === 'over') { s.overT += dt; updateFx(s, dt); }
    return;
  }
  const r = s.rin, e = s.effects;
  s.t += dt;
  tickEffects(s, dt);
  const h = s.turbinaHold;
  if (h && !h.fired) {
    h.t += dt;
    if (h.t >= BAL.forteCarga && POWERS.turbina_forte.canUse(s)) {
      usePower('turbina_forte'); h.fired = true;
    }
  }
  // velocidade base (dificuldade) x multiplicador temporário (só o mundo)
  s.speed = Math.min(BAL.velMax, s.speed + BAL.velAcel * dt);
  const ws = s.speed * worldMult(s), dist = ws * dt;
  s.bg += dist; s.score += dist / 10;
  addEco(s, BAL.ecoRegen * dt);
  if (s.lockedHP) {
    s.lockT += dt;
    if (s.lockT >= BAL.destravaTempo || s.lockOrbs >= BAL.destravaOrbes) destravar(s);
  } else if (s.hp < HP_MAX) {
    s.hp = Math.min(HP_MAX, s.hp + BAL.regenVida * dt);
  }
  // Rin
  const alvoOff = e.dash > 0 ? 60 : (e.atravessa > 0 || e.oito_brasas > 0 ? 30 : 0);
  r.dashOff += (alvoOff - r.dashOff) * Math.min(1, dt * (alvoOff > r.dashOff ? 18 : 5));
  if (e.autoDesvio > 0) autoDesvio(s, ws);
  const abaixar = input.duck || s.autoDuck;
  r.duck = abaixar && r.onGround;
  r.h = r.duck ? 30 : 56;
  const estavaNoChao = r.onGround;
  r.vy += GRAV * dt * (abaixar && !r.onGround ? 2.5 : 1);
  r.y += r.vy * dt;
  if (r.y >= GROUND) { r.y = GROUND; r.vy = 0; r.onGround = true; r.usedBurst = false; r.burst = false; }
  else r.onGround = false;
  if (!estavaNoChao && r.onGround) r.landT = 0;
  if (r.landT >= 0) {
    r.landT += dt;
    if (r.landT >= 2 / 15 || !r.onGround || r.duck) r.landT = -1;
  }
  if (r.duck) r.duckT += dt;
  else r.duckT = 0;
  if (r.hurtT >= 0) {
    r.hurtT += dt;
    if (r.hurtT >= 0.08 + 2 / 12) r.hurtT = -1;
  }
  if (r.powerT >= 0) {
    r.powerT += dt;
    if (r.powerT >= 0.14) r.powerT = -1;
  }
  const fracVel = Math.max(0, Math.min(1, (s.speed - BAL.velIni) / (BAL.velMax - BAL.velIni)));
  r.runPhase = ((r.runPhase || 0) + dt * (12 + 6 * fracVel)) % 8;
  if (r.inv > 0) r.inv = Math.max(0, r.inv - dt);
  if (e.engasgado > 0 && Math.random() < dt * 25) {
    s.fx.push({ type: 'smoke', x: r.x + r.dashOff, y: r.y - r.h + 10, vx: -80 - Math.random() * 60, vy: -30 - Math.random() * 40, t: 0, life: .8 });
  }
  if (e.prancha_dagua > 0 && Math.random() < dt * 22) {
    s.fx.push({ type: 'p', x: r.x + r.dashOff - 4, y: r.y - 2, vx: -160 - Math.random() * 140, vy: -60 - Math.random() * 110, t: 0, life: .38, cor: '140,220,255' });
  }
  // colossos da Maré Sombria
  if (typeof updateColosso === 'function') {
    updateColosso(s, dt);
    if (s.mode !== 'play') { updateFx(s, dt); return; }
  }
  // spawn (pausado durante encontro com colosso)
  if (!s.colosso) {
    s.next -= dist;
    if (s.next <= 0) spawn(s);
  }
  // obstáculos
  const rx = r.x + r.dashOff, ry = r.y - r.h;
  for (const o of s.obs) {
    o.x -= dist * cupulaFatorLocal(s, o.x + o.w / 2, o.y + o.h / 2);
    if (o.dead) continue;
    if (!o.ghost && overlap(rx, ry, r.w, r.h, o.x, o.y, o.w, o.h, -4)) {
      o.touched = true;
      const cx = o.x + o.w / 2, cy = o.y + o.h / 2;
      const ehTerreno = o.tipo === 'buraco' || o.tipo === 'espinhos';
      if (e.prancha_dagua > 0 && ehTerreno) {
        if (!o.surfed) {
          o.surfed = true;
          burst(s, rx + r.w / 2, GROUND, '110,210,255', 10);
          texto(s, rx, ry - 20, 'DESLIZOU!', '110,210,255');
        }
      }
      else if (e.atravessa > 0 || e.dash > 0) {
        if (o.tipo !== 'buraco') { o.dead = true; s.score += 20; burst(s, cx, cy, '255,210,80', 12); }
      }
      else if (e.invencivel > 0) {
        if (o.tipo !== 'buraco') { o.dead = true; s.score += 20; burst(s, cx, cy, '255,70,50', 14); }
      }
      else if (e.escudo > 0) {
        if (o.tipo === 'buraco') { o.ghost = true; texto(s, rx, ry - 20, 'ESCUDO', '120,230,255'); }
        else { o.dead = true; burst(s, cx, cy, '120,230,255', 12); texto(s, rx, ry - 20, 'ESCUDO', '120,230,255'); }
      }
      else if (r.inv > 0 || e.autoDesvio > 0) { /* passa sem dano */ }
      else if (s.atravessaUm > 0) { s.atravessaUm--; o.ghost = true; texto(s, rx, ry - 20, 'ATRAVESSOU', '210,150,255'); }
      else { dano(s, o); if (s.mode !== 'play') break; }
    } else if (!o.ghost && overlap(rx, ry, r.w, r.h, o.x, o.y, o.w, o.h, 16)) {
      o.close = true;
    }
    if (!o.passed && o.x + o.w < rx) {
      o.passed = true; s.score += 10; addEco(s, BAL.ecoPassar);
      if (o.close && !o.touched) {
        addEco(s, BAL.ecoQuase); texto(s, rx, ry - 20, 'QUASE! +' + BAL.ecoQuase);
        if (typeof audio !== 'undefined') audio.playSfx('quase');
      }
    }
  }
  if (s.mode !== 'play') { updateFx(s, dt); return; }
  s.obs = s.obs.filter(o => !o.dead && o.x + o.w > -40);
  // orbes
  for (const o of s.orbs) {
    o.x -= dist * cupulaFatorLocal(s, o.x, o.y);
    if (!o.got && overlap(rx, ry, r.w, r.h, o.x - 12, o.y - 12, 24, 24, 0)) {
      o.got = true; addEco(s, BAL.ecoOrbe); texto(s, o.x, o.y - 10, '+' + BAL.ecoOrbe + ' ECO');
      s.fx.push({ type: 'sprite_fx', sprite: 'orbe_eco_coleta', x: o.x, y: o.y, t: 0, life: 4 / 20 });
      if (typeof audio !== 'undefined') audio.playSfx('orbe');
      if (s.lockedHP) s.lockOrbs++;
    }
  }
  s.orbs = s.orbs.filter(o => !o.got && o.x > -30);
  updateFx(s, dt);
}
