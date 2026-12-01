'use strict';

const { test: base, expect } = require('@playwright/test');

const test = base.extend({
  gamePage: async ({ page }, use) => {
    const errors = [];

    page.on('console', msg => {
      if (msg.type() === 'error') {
        errors.push(`[console.error] ${msg.text()}`);
      }
    });

    page.on('pageerror', err => {
      errors.push(`[pageerror] ${err.message || String(err)}`);
    });

    await page.goto('/', { waitUntil: 'load' });
    await page.waitForFunction(() => Boolean(window.state && window.cv && window.POWERS));

    await use(page);

    expect(errors, 'Nenhum erro de console ou exceção de página é permitido').toEqual([]);
  }
});

/**
 * Converte coordenadas lógicas (960x400) para coordenadas de cliente no canvas.
 */
async function logicalToClient(page, lx, ly) {
  return page.evaluate(({ x, y }) => {
    const rect = window.cv.getBoundingClientRect();
    return {
      x: rect.left + (x / W) * rect.width,
      y: rect.top + (y / H) * rect.height
    };
  }, { x: lx, y: ly });
}

/**
 * Dispara um evento PointerEvent diretamente no canvas em coordenadas lógicas.
 */
async function dispatchCanvasPointer(page, type, lx, ly, pointerId = 1, pointerType = 'touch') {
  await page.evaluate(({ evType, x, y, pid, ptype }) => {
    const rect = window.cv.getBoundingClientRect();
    const clientX = rect.left + (x / W) * rect.width;
    const clientY = rect.top + (y / H) * rect.height;
    const ev = new PointerEvent(evType, {
      bubbles: true,
      cancelable: true,
      pointerId: pid,
      pointerType: ptype,
      isPrimary: pid === 1,
      button: 0,
      buttons: evType === 'pointerdown' ? 1 : 0,
      clientX,
      clientY
    });
    window.cv.dispatchEvent(ev);
  }, { evType: type, x: lx, y: ly, pid: pointerId, ptype: pointerType });
}

module.exports = {
  test,
  expect,
  logicalToClient,
  dispatchCanvasPointer
};
