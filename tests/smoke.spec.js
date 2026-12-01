'use strict';

const { test, expect } = require('./fixtures');

test.describe('Smoke da base e poderes da v2 (servidor local)', () => {
  test('carrega via HTTP localhost, expõe todos os globais esperados e desenha o canvas sem erros', async ({ gamePage }) => {
    const info = await gamePage.evaluate(() => {
      window.draw();
      return {
        protocol: location.protocol,
        hostname: location.hostname,
        mode: window.state.mode,
        canvasWidth: window.cv.width,
        canvasHeight: window.cv.height,
        globals: {
          state: typeof window.state === 'object' && window.state !== null,
          reset: typeof window.reset === 'function',
          update: typeof window.update === 'function',
          draw: typeof window.draw === 'function',
          POWERS: typeof window.POWERS === 'object' && window.POWERS !== null,
          usePower: typeof window.usePower === 'function',
          worldMult: typeof window.worldMult === 'function',
          cv: window.cv instanceof HTMLCanvasElement,
          input: typeof window.input === 'object' && window.input !== null
        },
        powerIds: Object.keys(window.POWERS).sort()
      };
    });

    expect(info.protocol).toBe('http:');
    expect(info.hostname).toBe('localhost');
    expect(info.mode).toBe('start');
    expect(info.canvasWidth).toBeGreaterThan(0);
    expect(info.canvasHeight).toBeGreaterThan(0);
    for (const [name, present] of Object.entries(info.globals)) {
      expect(present, `global window.${name} deve existir`).toBe(true);
    }
    expect(info.powerIds).toEqual([
      'cupula_instante',
      'estrondo',
      'oito_brasas',
      'passo_relampago',
      'prancha_dagua',
      'turbina',
      'turbina_forte',
      'vigilia_ferro'
    ]);
  });

  test('inicia a partida por teclado, faz pulo variável (soltar cedo) e abaixa corretamente', async ({ gamePage }) => {
    await gamePage.keyboard.press('Space');
    await gamePage.waitForFunction(() => window.state.mode === 'play');

    const res = await gamePage.evaluate(() => {
      // Pulo completo
      window.reset();
      window.state.obs = [];
      window.state.next = 99999;
      pressJump();
      const vyInicial = window.state.rin.vy;
      let picoCompleto = window.state.rin.y;
      for (let i = 0; i < 180; i++) {
        window.update(STEP);
        if (window.state.rin.y < picoCompleto) picoCompleto = window.state.rin.y;
        if (window.state.rin.onGround) break;
      }

      // Pulo curto (soltar cedo)
      window.reset();
      window.state.obs = [];
      window.state.next = 99999;
      pressJump();
      window.update(STEP);
      releaseJump();
      const vyCortado = window.state.rin.vy;
      let picoCurto = window.state.rin.y;
      for (let i = 0; i < 180; i++) {
        window.update(STEP);
        if (window.state.rin.y < picoCurto) picoCurto = window.state.rin.y;
        if (window.state.rin.onGround) break;
      }

      // Abaixar no chão e soltar
      window.input.duck = true;
      window.update(STEP);
      const duckAtivo = window.state.rin.duck;
      const alturaAbaixada = window.state.rin.h;

      window.input.duck = false;
      window.update(STEP);
      const duckSolto = window.state.rin.duck;
      const alturaNormal = window.state.rin.h;

      return {
        vyInicial,
        vyCortado,
        picoCompleto,
        picoCurto,
        duckAtivo,
        alturaAbaixada,
        duckSolto,
        alturaNormal
      };
    });

    expect(res.vyInicial).toBe(-820);
    expect(res.vyCortado).toBe(-300);
    expect(res.picoCompleto).toBeLessThan(res.picoCurto);
    expect(res.duckAtivo).toBe(true);
    expect(res.alturaAbaixada).toBe(30);
    expect(res.duckSolto).toBe(false);
    expect(res.alturaNormal).toBe(56);
  });

  test('Estrondo: segundo pulo no ar, destrói obstáculos no raio e limita a 1 uso por salto', async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.state.next = 99999;
      window.state.eco = 100;

      // Não pode ativar no chão
      const usoNoChao = window.usePower('estrondo');

      // Pula para ficar no ar
      pressJump();
      for (let i = 0; i < 10; i++) window.update(STEP);

      const r = window.state.rin;
      // Um obstáculo dentro do raio e outro bem fora
      const obsPerto = { x: r.x + 80, y: GROUND - 50, w: 30, h: 50 };
      const obsLonge = { x: r.x + 420, y: GROUND - 50, w: 30, h: 50 };
      window.state.obs = [obsPerto, obsLonge];

      const ecoAntes = window.state.eco;
      const scoreAntes = window.state.score;
      const usoNoAr = window.usePower('estrondo');
      const ecoDepois = window.state.eco;
      const vyEstrondo = r.vy;
      const scoreDepois = window.state.score;
      const pertoDestruido = Boolean(obsPerto.dead);
      const longeIntacto = !obsLonge.dead;

      // Segundo Estrondo no mesmo salto deve falhar
      const segundoUsoNoAr = window.usePower('estrondo');

      // Aterrissa e confirma que libera de novo no próximo salto
      window.state.obs = [];
      for (let i = 0; i < 240; i++) {
        window.update(STEP);
        if (window.state.rin.onGround) break;
      }
      const usedBurstAposPouso = window.state.rin.usedBurst;
      pressJump();
      window.update(STEP);
      window.state.eco = 100;
      const usoNoProximoSalto = window.usePower('estrondo');

      return {
        usoNoChao,
        usoNoAr,
        ecoGasto: Math.round(ecoAntes - ecoDepois),
        vyEstrondo,
        scoreGanho: Math.round(scoreDepois - scoreAntes),
        pertoDestruido,
        longeIntacto,
        segundoUsoNoAr,
        usedBurstAposPouso,
        usoNoProximoSalto
      };
    });

    expect(res.usoNoChao).toBe(false);
    expect(res.usoNoAr).toBe(true);
    expect(res.ecoGasto).toBe(35);
    expect(res.vyEstrondo).toBe(-760);
    expect(res.scoreGanho).toBe(50);
    expect(res.pertoDestruido).toBe(true);
    expect(res.longeIntacto).toBe(true);
    expect(res.segundoUsoNoAr).toBe(false);
    expect(res.usedBurstAposPouso).toBe(false);
    expect(res.usoNoProximoSalto).toBe(true);
  });

  test('Turbina rápida: dash 0,25 s com mundo 1,8×, quebra obstáculo sem dano e respeita cooldown de 1,2 s', async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.state.next = 99999;
      window.state.eco = 60;

      const ecoAntes = window.state.eco;
      const ativou = window.usePower('turbina');
      const ecoDepois = window.state.eco;
      const mult = window.worldMult(window.state);
      const dashDur = window.state.effects.dash;
      const cdIni = window.state.cd.turbina;

      // Bloqueado durante cooldown
      const duranteCd = window.usePower('turbina');

      // Colisão durante dash quebra obstáculo sem dano
      const obs = { x: window.state.rin.x + 50, y: GROUND - 50, w: 30, h: 50 };
      window.state.obs = [obs];
      for (let i = 0; i < 20; i++) window.update(STEP);
      const obsQuebrado = Boolean(obs.dead);
      const hpAposColisao = window.state.hp;

      // Avança além do cooldown (1,2 s)
      window.state.obs = [];
      for (let i = 0; i < 160; i++) window.update(STEP);
      const dashExpirado = window.state.effects.dash;
      const cdExpirado = window.state.cd.turbina;
      const multNormal = window.worldMult(window.state);
      const reativou = window.usePower('turbina');

      return {
        ativou,
        ecoGasto: Math.round(ecoAntes - ecoDepois),
        mult,
        dashDur,
        cdIni,
        duranteCd,
        obsQuebrado,
        hpAposColisao,
        dashExpirado,
        cdExpirado,
        multNormal,
        reativou
      };
    });

    expect(res.ativou).toBe(true);
    expect(res.ecoGasto).toBe(15);
    expect(res.mult).toBeCloseTo(1.8, 5);
    expect(res.dashDur).toBeCloseTo(0.25, 5);
    expect(res.cdIni).toBeCloseTo(1.2, 5);
    expect(res.duranteCd).toBe(false);
    expect(res.obsQuebrado).toBe(true);
    expect(res.hpAposColisao).toBe(100);
    expect(res.dashExpirado).toBe(0);
    expect(res.cdExpirado).toBe(0);
    expect(res.multNormal).toBe(1);
    expect(res.reativou).toBe(true);
  });

  test('Turbina forte: segurar 0,5 s atravessa por 3 s com mundo 1,6× e depois engasga 4 s', async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.state.next = 99999;
      window.state.eco = 80;

      turbinaPress();
      // 0,55 s segurando dispara Turbina forte automaticamente
      for (let i = 0; i < 66; i++) window.update(STEP);
      turbinaRelease();

      const ativouAtravessa = window.state.effects.atravessa > 2.5;
      const multDurante = window.worldMult(window.state);
      const turbinaForteFlag = window.state.turbinaForteAtivo;

      // Quebra obstáculo durante atravessa sem dano
      const obs = { x: window.state.rin.x + 80, y: GROUND - 50, w: 30, h: 50 };
      window.state.obs = [obs];
      for (let i = 0; i < 30; i++) window.update(STEP);
      const obsQuebrado = Boolean(obs.dead);
      const hpDurante = window.state.hp;

      // Avança até terminar os 3 s da Turbina forte
      window.state.obs = [];
      for (let i = 0; i < 360; i++) window.update(STEP);
      const atravessaFim = window.state.effects.atravessa;
      const engasgadoDur = window.state.effects.engasgado;
      const multApos = window.worldMult(window.state);

      return {
        ativouAtravessa,
        multDurante,
        turbinaForteFlag,
        obsQuebrado,
        hpDurante,
        atravessaFim,
        engasgadoDur,
        multApos
      };
    });

    expect(res.ativouAtravessa).toBe(true);
    expect(res.multDurante).toBeCloseTo(1.6, 5);
    expect(res.turbinaForteFlag).toBe(true);
    expect(res.obsQuebrado).toBe(true);
    expect(res.hpDurante).toBe(100);
    expect(res.atravessaFim).toBe(0);
    expect(res.engasgadoDur).toBeGreaterThan(3.5);
    expect(res.multApos).toBe(1);
  });

  test('Cúpula do Instante: escudo de 4 s absorve colisões e após expirar volta a sofrer dano', async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.state.next = 99999;
      window.state.eco = 50;

      const ecoAntes = window.state.eco;
      const ativou = window.usePower('cupula_instante');
      const ecoDepois = window.state.eco;
      const escudoIni = window.state.effects.escudo;

      // Colisão com escudo ativo absorve sem dano
      const obs1 = { x: window.state.rin.x + 40, y: GROUND - 50, w: 30, h: 50 };
      window.state.obs = [obs1];
      for (let i = 0; i < 30; i++) window.update(STEP);
      const obs1Absorvido = Boolean(obs1.dead);
      const hpComEscudo = window.state.hp;

      // Avança até expirar os 4 s do escudo
      window.state.obs = [];
      for (let i = 0; i < 480; i++) window.update(STEP);
      const escudoFim = window.state.effects.escudo;

      // Nova colisão após expirar deve causar dano
      const obs2 = { x: window.state.rin.x + 30, y: GROUND - 50, w: 30, h: 50 };
      window.state.obs = [obs2];
      for (let i = 0; i < 20; i++) window.update(STEP);
      const hpSemEscudo = window.state.hp;

      return {
        ativou,
        ecoGasto: Math.round(ecoAntes - ecoDepois),
        escudoIni,
        obs1Absorvido,
        hpComEscudo,
        escudoFim,
        hpSemEscudo
      };
    });

    expect(res.ativou).toBe(true);
    expect(res.ecoGasto).toBe(40);
    expect(res.escudoIni).toBe(4);
    expect(res.obs1Absorvido).toBe(true);
    expect(res.hpComEscudo).toBe(100);
    expect(res.escudoFim).toBe(0);
    expect(res.hpSemEscudo).toBeLessThan(100);
  });

  test('Pausa funciona com P, Esc e automaticamente ao ocultar a aba (visibilitychange)', async ({ gamePage }) => {
    await gamePage.evaluate(() => {
      window.reset();
      window.state.obs = [];
      window.state.next = 99999;
    });

    // Pausa com tecla P
    await gamePage.keyboard.press('KeyP');
    const pausadoP = await gamePage.evaluate(() => {
      const tAntes = window.state.t;
      const scoreAntes = window.state.score;
      for (let i = 0; i < 30; i++) window.update(STEP);
      window.draw();
      return {
        paused: window.state.paused,
        tCongelado: window.state.t === tAntes,
        scoreCongelado: window.state.score === scoreAntes
      };
    });
    expect(pausadoP.paused).toBe(true);
    expect(pausadoP.tCongelado).toBe(true);
    expect(pausadoP.scoreCongelado).toBe(true);

    // Retoma com Escape
    await gamePage.keyboard.press('Escape');
    const retomadoEsc = await gamePage.evaluate(() => window.state.paused);
    expect(retomadoEsc).toBe(false);

    // Pausa automática ao trocar de aba (visibilitychange com document.hidden = true)
    const pausadoVisibility = await gamePage.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      document.dispatchEvent(new Event('visibilitychange'));
      return window.state.paused;
    });
    expect(pausadoVisibility).toBe(true);
  });

  test('Recorde (rin_best) persiste em localStorage após recarregar a página e não regride', async ({ gamePage }) => {
    const scoreSalvo = await gamePage.evaluate(() => {
      localStorage.removeItem('rin_best');
      best = 0;
      window.reset();
      window.state.obs = [];
      window.state.next = 99999;
      window.state.score = 487.9;
      window.state.hp = 1;
      window.state.lockedHP = true;
      // Colisão fatal aciona gameOver naturalmente
      window.state.obs = [{ x: window.state.rin.x + 10, y: GROUND - 50, w: 30, h: 50 }];
      for (let i = 0; i < 20; i++) {
        window.update(STEP);
        if (window.state.mode === 'over') break;
      }
      return {
        mode: window.state.mode,
        scoreFinal: Math.floor(window.state.score),
        stored: localStorage.getItem('rin_best')
      };
    });

    expect(scoreSalvo.mode).toBe('over');
    expect(scoreSalvo.scoreFinal).toBeGreaterThanOrEqual(487);
    expect(Number(scoreSalvo.stored)).toBe(scoreSalvo.scoreFinal);

    // Recarrega a página e verifica persistência real no estado carregado
    await gamePage.reload({ waitUntil: 'load' });
    await gamePage.waitForFunction(() => Boolean(window.state && window.cv));

    const aposReload = await gamePage.evaluate(() => {
      const bestInicial = best;
      const storedInicial = Number(localStorage.getItem('rin_best'));

      // Partida com pontuação menor não deve sobrescrever o recorde
      window.reset();
      window.state.obs = [];
      window.state.next = 99999;
      window.state.score = 12;
      window.state.hp = 1;
      window.state.lockedHP = true;
      window.state.obs = [{ x: window.state.rin.x + 10, y: GROUND - 50, w: 30, h: 50 }];
      for (let i = 0; i < 20; i++) {
        window.update(STEP);
        if (window.state.mode === 'over') break;
      }
      window.draw();

      return {
        bestInicial,
        storedInicial,
        bestDepois: best,
        storedDepois: Number(localStorage.getItem('rin_best'))
      };
    });

    expect(aposReload.bestInicial).toBe(scoreSalvo.scoreFinal);
    expect(aposReload.storedInicial).toBe(scoreSalvo.scoreFinal);
    expect(aposReload.bestDepois).toBe(scoreSalvo.scoreFinal);
    expect(aposReload.storedDepois).toBe(scoreSalvo.scoreFinal);
  });

  test('Atalhos de teclado acionam os poderes e dano normal respeita invulnerabilidade de 1 s', async ({ gamePage }) => {
    await gamePage.evaluate(() => {
      window.reset();
      window.state.obs = [];
      window.state.next = 99999;
      window.state.eco = 100;
    });

    await gamePage.keyboard.press('KeyV');
    await gamePage.keyboard.press('KeyH');
    const aposTeclas1 = await gamePage.evaluate(() => ({
      escudo: window.state.effects.escudo,
      revelar: window.state.effects.revelar
    }));
    expect(aposTeclas1.escudo).toBeGreaterThan(3);
    expect(aposTeclas1.revelar).toBeGreaterThan(5);

    await gamePage.evaluate(() => {
      window.reset();
      window.state.obs = [];
      window.state.next = 99999;
      window.state.eco = 100;
    });
    await gamePage.keyboard.press('KeyG');
    const aposPassoRelampago = await gamePage.evaluate(() => window.state.effects.autoDesvio);
    expect(aposPassoRelampago).toBeGreaterThan(3);

    // Dano normal: -34 HP + 1 s invulnerável; impacto durante invul não fere; golpes seguintes reduzem HP até game over
    const danoRes = await gamePage.evaluate(() => {
      window.reset();
      window.state.next = 99999;
      window.state.obs = [{ x: window.state.rin.x + 10, y: GROUND - 50, w: 30, h: 50 }];
      for (let i = 0; i < 10; i++) window.update(STEP);
      const hp1 = window.state.hp;
      const inv1 = window.state.rin.inv;

      // Impacto durante invulnerabilidade de 1 s não causa dano
      window.state.obs = [{ x: window.state.rin.x + 10, y: GROUND - 50, w: 30, h: 50 }];
      for (let i = 0; i < 10; i++) window.update(STEP);
      const hpDuranteInv = window.state.hp;

      // Espera expirar invulnerabilidade e leva golpes até zerar a vida (considerando regen 2/s)
      let hp2 = hp1;
      for (let golpe = 0; golpe < 4 && window.state.mode === 'play'; golpe++) {
        window.state.obs = [];
        for (let i = 0; i < 132; i++) window.update(STEP);
        window.state.obs = [{ x: window.state.rin.x + 10, y: GROUND - 50, w: 30, h: 50 }];
        for (let i = 0; i < 10; i++) {
          window.update(STEP);
          if (window.state.mode === 'over') break;
        }
        if (golpe === 0) hp2 = window.state.hp;
      }

      return {
        hp1,
        inv1,
        hpDuranteInv,
        hp2,
        modeFinal: window.state.mode,
        hpFinal: window.state.hp
      };
    });

    expect(danoRes.hp1).toBeLessThan(100);
    expect(danoRes.inv1).toBeGreaterThan(0.8);
    expect(danoRes.hpDuranteInv).toBeGreaterThanOrEqual(danoRes.hp1);
    expect(danoRes.hp2).toBeLessThan(danoRes.hp1);
    expect(danoRes.modeFinal).toBe('over');
    expect(danoRes.hpFinal).toBe(0);
  });
});
