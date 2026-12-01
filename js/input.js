'use strict';

// ===== CONTROLES =====
var input = { duck: false };

function pressJump() {
  const s = state;
  if (s.paused) { s.paused = false; return; }
  if (s.mode === 'start' || (s.mode === 'over' && s.overT > 0.4)) { reset(); return; }
  if (s.mode !== 'play') return;
  const r = s.rin;
  if (r.onGround) { r.vy = JUMP_V; r.onGround = false; } else usePower('explosao');
}

function releaseJump() {
  const r = state.rin;
  if (state.mode === 'play' && !r.burst && r.vy < -300) r.vy = -300;
}

function motorPress() {
  const s = state;
  if (!livre(s) || s.motorHold) return;
  s.motorHold = { t: 0, fired: false };
}

function motorRelease() {
  const s = state, h = s.motorHold;
  s.motorHold = null;
  if (!h || h.fired || !livre(s)) return;
  if (h.t >= BAL.forteCarga && usePower('motorForte')) return;
  usePower('motor');
}

function setPause(v) {
  state.paused = v;
  if (v) { state.motorHold = null; input.duck = false; }
}

const KEYS_JUMP = ['Space', 'ArrowUp', 'KeyW'];
const KEYS_DUCK = ['ArrowDown', 'KeyS'];
const KEYS_MOTOR = ['KeyC', 'KeyZ'];
const KEY_POWER = {
  KeyX: 'explosao', KeyE: 'explosao', ShiftLeft: 'explosao', ShiftRight: 'explosao',
  KeyV: 'infinito', KeyQ: 'infinito',
  KeyB: 'furia', KeyF: 'furia',
  KeyG: 'raio', KeyR: 'raio',
  KeyH: 'visao', KeyT: 'visao',
  KeyD: 'prancha_dagua', KeyN: 'prancha_dagua'
};

// botões de toque (coordenadas lógicas 960x400): coluna à direita + linha embaixo
const BR = 42;
const BTNS = [
  { id: 'motor',         nome: 'MOTOR',       custo: '15/60', x: W - 52,  y: H - 52,  cor: '#d4a017' },
  { id: 'explosao',      nome: 'EXPLOSÃO',    custo: '35',    x: W - 52,  y: H - 142, cor: '#e8742a' },
  { id: 'infinito',      nome: 'INFINITO',    custo: '40',    x: W - 52,  y: H - 232, cor: '#3fb6d9' },
  { id: 'furia',         nome: 'FÚRIA',       custo: '80',    x: W - 142, y: H - 50,  cor: '#d23a3a' },
  { id: 'raio',          nome: 'RAIO',        custo: '45',    x: W - 232, y: H - 50,  cor: '#3a6fe0' },
  { id: 'visao',         nome: 'VISÃO',       custo: '30',    x: W - 322, y: H - 50,  cor: '#8a4fd0' },
  { id: 'prancha_dagua', nome: "DASH D'ÁGUA", custo: String(BAL.prancha_daguaCusto), x: W - 412, y: H - 50, cor: '#148fa0' }
];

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
  if (a === 'motor') motorRelease();
  if (a === 'duck' && ![...ptrs.values()].includes('duck')) input.duck = false;
}

function initInput() {
  addEventListener('keydown', e => {
    if (KEYS_JUMP.includes(e.code)) { e.preventDefault(); if (!e.repeat) pressJump(); }
    else if (KEYS_DUCK.includes(e.code)) { e.preventDefault(); input.duck = true; }
    else if (KEYS_MOTOR.includes(e.code)) { if (!e.repeat) motorPress(); }
    else if (KEY_POWER[e.code]) { if (!e.repeat) usePower(KEY_POWER[e.code]); }
    else if (['KeyP', 'Escape'].includes(e.code) && state.mode === 'play') setPause(!state.paused);
  });

  addEventListener('keyup', e => {
    if (KEYS_JUMP.includes(e.code)) releaseJump();
    if (KEYS_DUCK.includes(e.code)) input.duck = false;
    if (KEYS_MOTOR.includes(e.code)) motorRelease();
  });

  cv.addEventListener('pointerdown', e => {
    e.preventDefault();
    try { cv.setPointerCapture(e.pointerId); } catch (err) {}
    const s = state, p = toLogical(e);
    let a = 'none';
    const btn = (s.mode === 'play' && !s.paused) ? btnAt(p) : null;
    if (btn) {
      if (btn.id === 'motor') { a = 'motor'; motorPress(); }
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
    if (document.hidden && state.mode === 'play') setPause(true);
  });
}
