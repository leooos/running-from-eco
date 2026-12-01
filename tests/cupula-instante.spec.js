'use strict';

const { test, expect } = require('./fixtures');

test.describe('Cúpula do Instante (cupula_instante) — desaceleração ao redor, escudo e volta suave', () => {
  test('01. Mede distância percorrida por um obstáculo com e sem a Cúpula do Instante na mesma velocidade base', async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      const velocidadeBase = 500;
      const passos = 120; // 1 s exato com STEP = 1/120

      function simularDistancia(ativarCupula, xInicial) {
        window.reset();
        window.state.next = 99999;
        window.state.speed = velocidadeBase;
        window.state.eco = 100;

        // Obstáculo posicionado à frente sem colidir com a Rin durante 1 s ou longe do centro
        const obs = { x: xInicial, y: GROUND - 45, w: 30, h: 45 };
        const orb = { x: xInicial + 40, y: GROUND - 130 };
        window.state.obs = [obs];
        window.state.orbs = [orb];

        if (ativarCupula) window.usePower('cupula_instante');

        const xObsIni = obs.x;
        const xOrbIni = orb.x;
        const bgIni = window.state.bg;

        for (let i = 0; i < passos; i++) {
          // Mantém a mesma velocidade base para comparação justa
          window.state.speed = velocidadeBase;
          window.update(STEP);
        }

        return {
          distObs: xObsIni - obs.x,
          distOrb: xOrbIni - orb.x,
          distBg: window.state.bg - bgIni,
          multFinal: window.worldMult(window.state)
        };
      }

      // Obstáculo distante (fora do raio local, sofre a desaceleração do mundo ao redor)
      const distanteSem = simularDistancia(false, 900);
      const distanteCom = simularDistancia(true, 900);

      // Obstáculo próximo (dentro do núcleo da cúpula durante todo o trecho de medição: 1/3 s, sem colidir)
      function simularCurto(ativarCupula) {
        window.reset();
        window.state.next = 99999;
        window.state.speed = 360;
        window.state.eco = 100;
        const obs = { x: window.state.rin.x + 175, y: GROUND - 45, w: 30, h: 45 };
        window.state.obs = [obs];
        if (ativarCupula) window.usePower('cupula_instante');
        const xIni = obs.x;
        for (let i = 0; i < 40; i++) { // 1/3 s -> 120 px sem o poder (não encosta na Rin)
          window.state.speed = 360;
          window.update(STEP);
        }
        return xIni - obs.x;
      }

      const pertoSem = simularCurto(false);
      const pertoCom = simularCurto(true);

      return {
        distanteSem,
        distanteCom,
        pertoSem,
        pertoCom,
        balMult: BAL.cupula_instanteMult,
        balPertoMult: BAL.cupula_instantePertoMult
      };
    });

    // Mundo ao redor e obstáculo fora do núcleo andam a ~BAL.cupula_instanteMult (0,5x)
    expect(res.distanteSem.distObs).toBeCloseTo(500, 0);
    expect(res.distanteCom.distObs).toBeLessThan(res.distanteSem.distObs * 0.65);
    expect(res.distanteCom.distBg).toBeLessThan(res.distanteSem.distBg * 0.6);
    expect(res.distanteCom.distOrb).toBeLessThan(res.distanteSem.distOrb * 0.65);
    expect(res.distanteCom.multFinal).toBeCloseTo(res.balMult, 4);

    // Obstáculo dentro da cúpula desacelera ainda mais (~BAL.cupula_instantePertoMult = 0,35x)
    expect(res.pertoSem).toBeCloseTo(120, 0);
    expect(res.pertoCom).toBeLessThan(res.pertoSem * 0.45);
    expect(res.pertoCom / res.pertoSem).toBeCloseTo(res.balPertoMult, 1);
  });

  test('02. Escudo de 4 s continua absorvendo colisões (chão, voador, espinhos e buraco) enquanto desacelera', async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.state.next = 99999;
      window.state.eco = 100;

      const ativou = window.usePower('cupula_instante');
      const durIni = window.state.effects.escudo;

      const obsChao = { x: window.state.rin.x + 50, y: GROUND - 50, w: 30, h: 50 };
      const obsEspinhos = { x: window.state.rin.x + 120, y: GROUND - 22, w: 56, h: 22, tipo: 'espinhos' };
      const obsBuraco = { x: window.state.rin.x + 210, y: GROUND - 8, w: 64, h: H - GROUND + 8, tipo: 'buraco' };
      window.state.obs = [obsChao, obsEspinhos, obsBuraco];

      for (let i = 0; i < 360; i++) window.update(STEP); // 3 s com escudo ativo

      const durante = {
        escudoRestante: window.state.effects.escudo,
        hp: window.state.hp,
        chaoAbsorvido: Boolean(obsChao.dead),
        espinhosAbsorvido: Boolean(obsEspinhos.dead),
        buracoGhost: Boolean(obsBuraco.ghost)
      };

      // Avança mais 1,1 s para expirar os 4 s do escudo
      window.state.obs = [];
      for (let i = 0; i < 132; i++) window.update(STEP);

      // Colisão após expirar deve causar dano normalmente
      const obsDepois = { x: window.state.rin.x + 25, y: GROUND - 50, w: 30, h: 50 };
      window.state.obs = [obsDepois];
      for (let i = 0; i < 20; i++) window.update(STEP);

      return {
        ativou,
        durIni,
        durante,
        escudoFim: window.state.effects.escudo,
        multFim: window.worldMult(window.state),
        hpDepois: window.state.hp
      };
    });

    expect(res.ativou).toBe(true);
    expect(res.durIni).toBe(4);
    expect(res.durante.escudoRestante).toBeGreaterThan(0.5);
    expect(res.durante.hp).toBe(100);
    expect(res.durante.chaoAbsorvido).toBe(true);
    expect(res.durante.espinhosAbsorvido).toBe(true);
    expect(res.durante.buracoGhost).toBe(true);
    expect(res.escudoFim).toBe(0);
    expect(res.multFim).toBe(1);
    expect(res.hpDepois).toBeLessThan(100);
  });

  test('03. Ao terminar o efeito, a velocidade dos obstáculos volta ao normal de forma suave sem teleporte', async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.state.next = 99999;
      window.state.speed = 480;
      window.state.eco = 100;
      window.usePower('cupula_instante');

      // Avança 3,0 s (ainda em desaceleração plena)
      for (let i = 0; i < 360; i++) {
        window.state.speed = 480;
        window.update(STEP);
      }

      // Coloca um obstáculo à direita e acompanha o passo a passo durante os últimos 1,0 s + 0,4 s após o fim
      const obs = { x: 920, y: GROUND - 45, w: 30, h: 45 };
      window.state.obs = [obs];

      const dxPorPasso = [];
      const multPorPasso = [];
      const dxNormal = 480 * STEP; // 4,0 px por passo

      for (let i = 0; i < 168; i++) { // 1,4 s
        window.state.speed = 480;
        const xAntes = obs.x;
        window.update(STEP);
        dxPorPasso.push(xAntes - obs.x);
        multPorPasso.push(window.worldMult(window.state));
        // Mantém o obstáculo à direita para não sair do cenário nem colidir
        if (obs.x < 500) obs.x = 920;
      }

      let maxSaltoConsecutivo = 0;
      let maxDx = 0;
      for (let i = 0; i < dxPorPasso.length; i++) {
        if (dxPorPasso[i] > maxDx) maxDx = dxPorPasso[i];
        if (i > 0) {
          const diff = Math.abs(dxPorPasso[i] - dxPorPasso[i - 1]);
          if (diff > maxSaltoConsecutivo) maxSaltoConsecutivo = diff;
        }
      }

      // Amostras na fase plena (3,1 s), meio da saída suave (~3,7 s) e após terminar (> 4,0 s)
      const multPleno = multPorPasso[10];
      const multMeioSaida = multPorPasso[84];
      const multApos = multPorPasso[multPorPasso.length - 1];
      const dxPleno = dxPorPasso[10];
      const dxMeioSaida = dxPorPasso[84];
      const dxApos = dxPorPasso[dxPorPasso.length - 1];

      return {
        dxNormal,
        maxDx,
        maxSaltoConsecutivo,
        multPleno,
        multMeioSaida,
        multApos,
        dxPleno,
        dxMeioSaida,
        dxApos,
        intensidadeFinal: window.state.cupulaIntensidade
      };
    });

    // Nenhum passo ultrapassa o deslocamento normal (sem teleporte/pulo brusco)
    expect(res.maxDx).toBeLessThanOrEqual(res.dxNormal + 0.01);
    // Variação entre passos consecutivos de 1/120 s é suave (muito abaixo de 1 px)
    expect(res.maxSaltoConsecutivo).toBeLessThan(0.15);

    // Transição contínua: desacelerado -> intermediário -> velocidade normal
    expect(res.multPleno).toBeCloseTo(0.5, 2);
    expect(res.multMeioSaida).toBeGreaterThan(res.multPleno + 0.05);
    expect(res.multMeioSaida).toBeLessThan(res.multApos - 0.05);
    expect(res.multApos).toBe(1);
    expect(res.dxMeioSaida).toBeGreaterThan(res.dxPleno);
    expect(res.dxApos).toBeCloseTo(res.dxNormal, 2);
    expect(res.intensidadeFinal).toBe(0);
  });

  test('04. Combina de forma previsível com Oito Brasas, Turbina e Passo-Relâmpago, preservando física, STEP e botões', async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.state.next = 99999;
      window.state.eco = 100;
      window.usePower('cupula_instante');

      // Com Oito Brasas (2x * 0.5 = 1.0)
      window.state.eco = 100;
      window.usePower('oito_brasas');
      const multOitoBrasas = window.worldMult(window.state);

      // Com Turbina rápida (1.8x * 0.5 = 0.9)
      window.reset();
      window.state.next = 99999;
      window.state.eco = 100;
      window.usePower('cupula_instante');
      window.usePower('turbina');
      const multTurbina = window.worldMult(window.state);

      // Com Turbina forte (1.6x * 0.5 = 0.8)
      window.reset();
      window.state.next = 99999;
      window.state.eco = 100;
      window.usePower('cupula_instante');
      window.usePower('turbina_forte');
      const multTurbinaForte = window.worldMult(window.state);

      // Com Passo-Relâmpago ativo ao mesmo tempo, desvio automático continua funcionando
      window.reset();
      window.state.next = 99999;
      window.state.eco = 100;
      window.usePower('cupula_instante');
      window.usePower('passo_relampago');
      const obsAuto = { x: window.state.rin.x + 220, y: GROUND - 50, w: 32, h: 50 };
      window.state.obs = [obsAuto];
      let saltouComCupula = false;
      for (let i = 0; i < 240; i++) {
        window.update(STEP);
        if (!window.state.rin.onGround) saltouComCupula = true;
      }

      // Renderiza tela inicial e partida ativa com cúpula plena e na saída suave
      window.reset();
      window.state.mode = 'start';
      window.draw();

      window.reset();
      window.state.next = 99999;
      window.state.eco = 100;
      window.usePower('cupula_instante');
      window.state.obs = [
        { x: window.state.rin.x + 120, y: GROUND - 50, w: 30, h: 50 },
        { x: window.state.rin.x + 500, y: GROUND - 76, w: 44, h: 36, fly: true }
      ];
      window.draw();
      for (let i = 0; i < 440; i++) window.update(STEP); // fase de saída suave
      window.draw();

      return {
        multOitoBrasas,
        multTurbina,
        multTurbinaForte,
        esperadoOitoBrasas: BAL.oito_brasasMult * BAL.cupula_instanteMult,
        esperadoTurbina: BAL.dashMult * BAL.cupula_instanteMult,
        esperadoTurbinaForte: BAL.forteMult * BAL.cupula_instanteMult,
        saltouComCupula,
        hpComAutoDesvio: window.state.hp,
        step: STEP,
        grav: GRAV,
        jumpV: JUMP_V,
        totalBotoes: BTNS.length,
        btnCupula: BTNS.find(b => b.id === 'cupula_instante')
      };
    });

    expect(res.multOitoBrasas).toBeCloseTo(res.esperadoOitoBrasas, 4);
    expect(res.multTurbina).toBeCloseTo(res.esperadoTurbina, 4);
    expect(res.multTurbinaForte).toBeCloseTo(res.esperadoTurbinaForte, 4);
    expect(res.saltouComCupula).toBe(true);
    expect(res.hpComAutoDesvio).toBe(100);
    expect(res.step).toBe(1 / 120);
    expect(res.grav).toBe(2600);
    expect(res.jumpV).toBe(-820);
    expect(res.totalBotoes).toBe(7);
    expect(res.btnCupula).toMatchObject({ x: 960 - 52, y: 400 - 232 });
  });
});
