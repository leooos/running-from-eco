'use strict';

const { test, expect } = require('./fixtures');

test.describe('Soak do Passo-Relâmpago em velocidade alta (60–90 s simulados)', () => {
  test('mantém Rin viva por 75 s em velocidade máxima com Passo-Relâmpago ativo, sem dano nem vazamento de entidades', async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.state.speed = BAL.velMax;
      // Garante pontuação > 150 desde o início para spawnar obstáculos de chão e voadores
      window.state.score = 200;
      window.state.eco = 100;
      window.usePower('passo_relampago');

      const duracaoSegundos = 75;
      const totalPassos = duracaoSegundos * 120;
      let pulos = 0;
      let abaixadas = 0;
      let estavaNoChao = true;
      let estavaAbaixada = false;
      let maxObs = 0;
      let maxOrbs = 0;
      let maxFx = 0;
      let viuVoador = false;
      let viuChao = false;

      for (let i = 0; i < totalPassos; i++) {
        // Renova o Passo-Relâmpago continuamente para o teste de soak em velocidade alta
        if (window.state.effects.autoDesvio < 1.0) {
          window.state.effects.autoDesvio = BAL.passo_relampagoDur;
        }

        window.update(STEP);

        if (estavaNoChao && !window.state.rin.onGround) pulos++;
        estavaNoChao = window.state.rin.onGround;

        const estaAbaixada = Boolean(window.state.autoDuck && window.state.rin.duck);
        if (!estavaAbaixada && estaAbaixada) abaixadas++;
        estavaAbaixada = estaAbaixada;

        for (const o of window.state.obs) {
          if (o.fly) viuVoador = true;
          else viuChao = true;
        }

        if (window.state.obs.length > maxObs) maxObs = window.state.obs.length;
        if (window.state.orbs.length > maxOrbs) maxOrbs = window.state.orbs.length;
        if (window.state.fx.length > maxFx) maxFx = window.state.fx.length;

        // Exercita o render periodicamente durante o soak
        if (i % 120 === 0) window.draw();
        if (window.state.mode !== 'play') break;
      }

      return {
        mode: window.state.mode,
        t: window.state.t,
        hp: window.state.hp,
        speed: window.state.speed,
        score: window.state.score,
        pulos,
        abaixadas,
        viuChao,
        viuVoador,
        maxObs,
        maxOrbs,
        maxFx
      };
    });

    expect(res.mode).toBe('play');
    expect(res.t).toBeGreaterThanOrEqual(74.9);
    expect(res.hp).toBe(100);
    expect(res.speed).toBe(900);
    expect(res.score).toBeGreaterThan(5000);
    expect(res.viuChao).toBe(true);
    expect(res.viuVoador).toBe(true);
    expect(res.pulos).toBeGreaterThan(5);
    expect(res.abaixadas).toBeGreaterThan(0);
    expect(res.maxObs).toBeLessThan(30);
    expect(res.maxOrbs).toBeLessThan(30);
    expect(res.maxFx).toBeLessThan(500);
  });
});
