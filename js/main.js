'use strict';

// ===== CANVAS, LOOP (PASSO FIXO) E SERVICE WORKER =====
var cv = document.getElementById('c');
const ctx = cv.getContext('2d');

function resize() {
  const dpr = window.devicePixelRatio || 1;
  const s = Math.min(innerWidth / W, innerHeight / H);
  cv.style.width = W * s + 'px';
  cv.style.height = H * s + 'px';
  cv.width = Math.round(W * s * dpr);
  cv.height = Math.round(H * s * dpr);
  ctx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
  ctx.imageSmoothingEnabled = false;
}

addEventListener('resize', resize);
resize();

reset();
state.mode = 'start';
initInput();

let last = performance.now(), acc = 0;
function frame(now) {
  acc += Math.min(0.25, Math.max(0, (now - last) / 1000));
  last = now;
  while (acc >= STEP) { update(STEP); acc -= STEP; }
  draw();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js');
}
