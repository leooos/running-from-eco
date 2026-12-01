'use strict';

// ===== CONTROLES =====
var input = { duck: false };

function pressJump() {
  const s = state;
  if (s.paused) { setPause(false); return; }
  if (s.mode === 'start' || (s.mode === 'over' && s.overT > 0.4)) {
    reset();
    if (typeof audio !== 'undefined') audio.onRunStart();
    return;
  }
  if (s.mode !== 'play') return;
  const r = s.rin;
  if (r.onGround) {
    r.vy = JUMP_V; r.onGround = false;
    if (typeof audio !== 'undefined') audio.playSfx('pulo');
  } else usePower('estrondo');
}

function releaseJump() {
  const r = state.rin;
  if (state.mode === 'play' && !r.burst && r.vy < -300) r.vy = -300;
}

function turbinaPress() {
  const s = state;
  if (!livre(s) || s.turbinaHold) return;
  s.turbinaHold = { t: 0, fired: false };
}

function turbinaRelease() {
  const s = state, h = s.turbinaHold;
  s.turbinaHold = null;
  if (!h || h.fired || !livre(s)) return;
  if (h.t >= BAL.forteCarga && usePower('turbina_forte')) return;
  usePower('turbina');
}

function setPause(v) {
  state.paused = v;
  if (v) {
    state.turbinaHold = null;
    input.duck = false;
    if (typeof audio !== 'undefined') audio.pause();
  } else {
    if (typeof audio !== 'undefined') audio.resume();
  }
}

const KEYS_JUMP = ['Space', 'ArrowUp', 'KeyW'];
const KEYS_DUCK = ['ArrowDown', 'KeyS'];
const KEYS_TURBINA = ['KeyC', 'KeyZ'];
const KEY_POWER = {
  KeyX: 'estrondo', KeyE: 'estrondo', ShiftLeft: 'estrondo', ShiftRight: 'estrondo',
  KeyV: 'cupula_instante', KeyQ: 'cupula_instante',
  KeyB: 'oito_brasas', KeyF: 'oito_brasas',
  KeyG: 'passo_relampago', KeyR: 'passo_relampago',
  KeyH: 'vigilia_ferro', KeyT: 'vigilia_ferro',
  KeyD: 'prancha_dagua', KeyN: 'prancha_dagua'
};

// botões de toque (coordenadas lógicas 960x400): coluna à direita + linha embaixo
const BR = 42;
const BTNS = [
  { id: 'turbina',         nome: 'TURBINA',            custo: '15/60', x: W - 52,  y: H - 52,  cor: '#d4a017' },
  { id: 'estrondo',        nome: 'ESTRONDO',           custo: '35',    x: W - 52,  y: H - 142, cor: '#e8742a' },
  { id: 'cupula_instante', nome: 'CÚPULA DO INSTANTE', custo: '40',    x: W - 52,  y: H - 232, cor: '#3fb6d9' },
  { id: 'oito_brasas',     nome: 'OITO BRASAS',        custo: '80',    x: W - 142, y: H - 50,  cor: '#d23a3a' },
  { id: 'passo_relampago', nome: 'PASSO-RELÂMPAGO',    custo: '45',    x: W - 232, y: H - 50,  cor: '#3a6fe0' },
  { id: 'vigilia_ferro',   nome: 'VIGÍLIA DE FERRO',   custo: '30',    x: W - 322, y: H - 50,  cor: '#8a4fd0' },
  { id: 'prancha_dagua',   nome: "PRANCHA D'ÁGUA",     custo: String(BAL.prancha_daguaCusto), x: W - 412, y: H - 50, cor: '#148fa0' }
];

// botão de som/mudo no canto superior direito (fora dos 7 botões de poder)
var MUTE_BTN = { x: W - 98, y: 44, w: 82, h: 30, pad: 6 };

function muteBtnAt(p) {
  const m = MUTE_BTN, pad = m.pad || 0;
  return p.x >= m.x - pad && p.x <= m.x + m.w + pad && p.y >= m.y - pad && p.y <= m.y + m.h + pad;
}

function btnAt(p) {
  let best = null, bd = 1e9;
  for (const b of BTNS) {
    const d = Math.hypot(p.x - b.x, p.y - b.y);
    if (d < BR + 6 && d < bd) { bd = d; best = b; }
  }
  return best;
}

const ptrs = new Map();

function toLogical(e) {
  const b = cv.getBoundingClientRect();
  return { x: (e.clientX - b.left) / b.width * W, y: (e.clientY - b.top) / b.height * H };
}

function ptrUp(e) {
  const a = ptrs.get(e.pointerId);
  ptrs.delete(e.pointerId);
  if (a === 'jump') releaseJump();
  if (a === 'turbina') turbinaRelease();
  if (a === 'duck' && ![...ptrs.values()].includes('duck')) input.duck = false;
}

function initInput() {
  addEventListener('keydown', e => {
    if (typeof audio !== 'undefined') audio.unlock();
    if (e.code === 'KeyM') {
      if (!e.repeat && typeof audio !== 'undefined') audio.toggleMute();
      return;
    }
    if (KEYS_JUMP.includes(e.code)) { e.preventDefault(); if (!e.repeat) pressJump(); }
    else if (KEYS_DUCK.includes(e.code)) { e.preventDefault(); input.duck = true; }
    else if (KEYS_TURBINA.includes(e.code)) { if (!e.repeat) turbinaPress(); }
    else if (KEY_POWER[e.code]) { if (!e.repeat) usePower(KEY_POWER[e.code]); }
    else if (['KeyP', 'Escape'].includes(e.code) && state.mode === 'play') setPause(!state.paused);
  });

  addEventListener('keyup', e => {
    if (KEYS_JUMP.includes(e.code)) releaseJump();
    if (KEYS_DUCK.includes(e.code)) input.duck = false;
    if (KEYS_TURBINA.includes(e.code)) turbinaRelease();
  });

  cv.addEventListener('pointerdown', e => {
    e.preventDefault();
    try { cv.setPointerCapture(e.pointerId); } catch (err) {}
    if (typeof audio !== 'undefined') audio.unlock();
    const s = state, p = toLogical(e);
    if (muteBtnAt(p)) {
      if (typeof audio !== 'undefined') audio.toggleMute();
      ptrs.set(e.pointerId, 'mute');
      return;
    }
    let a = 'none';
    const btn = (s.mode === 'play' && !s.paused) ? btnAt(p) : null;
    if (btn) {
      if (btn.id === 'turbina') { a = 'turbina'; turbinaPress(); }
      else { a = 'power'; usePower(btn.id); }
    } else if (p.x < W / 2 || s.mode !== 'play' || s.paused) {
      a = 'jump'; pressJump();
    } else {
      a = 'duck'; input.duck = true;
    }
    ptrs.set(e.pointerId, a);
  });

  cv.addEventListener('pointerup', ptrUp);
  cv.addEventListener('pointercancel', ptrUp);
  cv.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (state.mode === 'play') setPause(true);
      else if (typeof audio !== 'undefined') audio.pause();
    } else if (state.mode !== 'play' && !state.paused) {
      if (typeof audio !== 'undefined') audio.resume();
    }
  });
  addEventListener('pagehide', () => {
    if (typeof audio !== 'undefined') audio.pause();
  });
}
