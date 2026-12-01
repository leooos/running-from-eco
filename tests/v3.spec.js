'use strict';

const { test, expect, logicalToClient, dispatchCanvasPointer } = require('./fixtures');

test.describe('Suíte v3 — Poderes, engasgo, toque dos 6 botões e game over (24 casos)', () => {
  // ===== GRUPO A: OITO BRASAS E DESTRAVE DA VIDA EM 1% (6 casos) =====

  test('01. Oito Brasas exige 80 Eco, concede 5 s invencível, mundo 2× e quebra obstáculos sem dano', async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.state.next = 99999;

      // Eco insuficiente
      window.state.eco = 79;
      const semEco = window.usePower('oito_brasas');

      // Eco suficiente
      window.state.eco = 100;
      const ativou = window.usePower('oito_brasas');
      const ecoRestante = window.state.eco;
      const oitoBrasasDur = window.state.effects.oito_brasas;
      const invDur = window.state.effects.invencivel;
      const mult = window.worldMult(window.state);

      // Obstáculo é quebrado sem perda de vida
      const obs = { x: window.state.rin.x + 60, y: GROUND - 50, w: 32, h: 50 };
      window.state.obs = [obs];
      for (let i = 0; i < 30; i++) window.update(STEP);
      window.draw();

      return {
        semEco,
        ativou,
        ecoRestante,
        oitoBrasasDur,
        invDur,
        mult,
        obsQuebrado: Boolean(obs.dead),
        hp: window.state.hp
      };
    });

    expect(res.semEco).toBe(false);
    expect(res.ativou).toBe(true);
    expect(res.ecoRestante).toBe(20);
    expect(res.oitoBrasasDur).toBe(5);
    expect(res.invDur).toBe(5);
    expect(res.mult).toBe(2);
    expect(res.obsQuebrado).toBe(true);
    expect(res.hp).toBe(100);
  });

  test('02. Ao terminar as Oito Brasas (5 s), vida trava em 1% sem regeneração', async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.state.next = 99999;
      window.state.eco = 100;
      window.usePower('oito_brasas');

      // Avança 5,1 s (612 passos de 1/120 s)
      for (let i = 0; i < 612; i++) window.update(STEP);
      const aposOitoBrasas = {
        oito_brasas: window.state.effects.oito_brasas,
        lockedHP: window.state.lockedHP,
        hp: window.state.hp,
        mult: window.worldMult(window.state)
      };

      // Mais 5 s travado em 1% sem orbes -> vida não pode regenerar
      for (let i = 0; i < 600; i++) window.update(STEP);
      window.draw();

      return {
        aposOitoBrasas,
        hpAindaTravado: window.state.hp,
        lockedAindaAtivo: window.state.lockedHP
      };
    });

    expect(res.aposOitoBrasas.oito_brasas).toBe(0);
    expect(res.aposOitoBrasas.lockedHP).toBe(true);
    expect(res.aposOitoBrasas.hp).toBe(1);
    expect(res.aposOitoBrasas.mult).toBe(1);
    expect(res.hpAindaTravado).toBe(1);
    expect(res.lockedAindaAtivo).toBe(true);
  });

  test('03. Oito Brasas não pode ser reativada enquanto a vida estiver travada em 1%', async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.state.next = 99999;
      window.state.eco = 100;
      window.usePower('oito_brasas');

      for (let i = 0; i < 620; i++) window.update(STEP);
      window.state.eco = 100;

      const podeUsar = window.POWERS.oito_brasas.canUse(window.state);
      const tentouUsar = window.usePower('oito_brasas');

      return {
        lockedHP: window.state.lockedHP,
        podeUsar,
        tentouUsar,
        ecoIntacto: window.state.eco
      };
    });

    expect(res.lockedHP).toBe(true);
    expect(res.podeUsar).toBe(false);
    expect(res.tentouUsar).toBe(false);
    expect(res.ecoIntacto).toBe(100);
  });

  test('04. Com vida travada em 1%, qualquer golpe direto é fatal (game over)', async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.state.next = 99999;
      window.state.eco = 100;
      window.usePower('oito_brasas');

      // Espera Oito Brasas terminar e travar vida em 1%
      for (let i = 0; i < 620; i++) window.update(STEP);

      // Obstáculo direto na Rin
      window.state.obs = [{ x: window.state.rin.x + 20, y: GROUND - 50, w: 30, h: 50 }];
      for (let i = 0; i < 20; i++) {
        window.update(STEP);
        if (window.state.mode === 'over') break;
      }

      return {
        mode: window.state.mode,
        hp: window.state.hp
      };
    });

    expect(res.mode).toBe('over');
    expect(res.hp).toBe(0);
  });

  test('05. Destrave da vida em 1% ao coletar 3 orbes sobe a vida para 35', async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.state.next = 99999;
      window.state.lockedHP = true;
      window.state.hp = 1;
      window.state.lockT = 0;
      window.state.lockOrbs = 0;

      const ry = window.state.rin.y - 25;
      window.state.orbs = [
        { x: window.state.rin.x + 60, y: ry },
        { x: window.state.rin.x + 140, y: ry },
        { x: window.state.rin.x + 220, y: ry }
      ];

      let destravou = false;
      for (let i = 0; i < 240; i++) {
        window.update(STEP);
        if (!window.state.lockedHP) {
          destravou = true;
          break;
        }
      }

      return {
        destravou,
        lockOrbs: window.state.lockOrbs,
        lockedHP: window.state.lockedHP,
        hp: window.state.hp
      };
    });

    expect(res.destravou).toBe(true);
    expect(res.lockOrbs).toBe(3);
    expect(res.lockedHP).toBe(false);
    expect(res.hp).toBeGreaterThanOrEqual(35);
  });

  test('06. Destrave da vida em 1% por tempo (20 s) sem coletar orbes', async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.state.next = 99999;
      window.state.lockedHP = true;
      window.state.hp = 1;
      window.state.lockT = 0;
      window.state.lockOrbs = 0;

      // 19 s -> ainda travada em 1%
      for (let i = 0; i < 19 * 120; i++) window.update(STEP);
      const aos19s = {
        lockedHP: window.state.lockedHP,
        hp: window.state.hp
      };

      // +1,5 s (20,5 s total) -> destrava para >= 35 e volta a permitir Oito Brasas
      for (let i = 0; i < 180; i++) window.update(STEP);
      window.state.eco = 100;

      return {
        aos19s,
        lockedDepois: window.state.lockedHP,
        hpDepois: window.state.hp,
        oitoBrasasLiberada: window.POWERS.oito_brasas.canUse(window.state)
      };
    });

    expect(res.aos19s.lockedHP).toBe(true);
    expect(res.aos19s.hp).toBe(1);
    expect(res.lockedDepois).toBe(false);
    expect(res.hpDepois).toBeGreaterThanOrEqual(35);
    expect(res.oitoBrasasLiberada).toBe(true);
  });

  // ===== GRUPO B: PASSO-RELÂMPAGO / DESVIO AUTOMÁTICO (5 casos) =====

  test('07. Passo-Relâmpago custa 45 Eco, dura 4 s e limpa autoDuck ao expirar', async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.state.next = 99999;

      window.state.eco = 44;
      const semEco = window.usePower('passo_relampago');

      window.state.eco = 50;
      const ativou = window.usePower('passo_relampago');
      const ecoRestante = window.state.eco;
      const duracao = window.state.effects.autoDesvio;

      // Avança 4,1 s até expirar
      for (let i = 0; i < 492; i++) window.update(STEP);

      return {
        semEco,
        ativou,
        ecoRestante,
        duracao,
        expirou: window.state.effects.autoDesvio,
        autoDuck: window.state.autoDuck
      };
    });

    expect(res.semEco).toBe(false);
    expect(res.ativou).toBe(true);
    expect(res.ecoRestante).toBe(5);
    expect(res.duracao).toBe(4);
    expect(res.expirou).toBe(0);
    expect(res.autoDuck).toBe(false);
  });

  test('08. Passo-Relâmpago desvia automaticamente de obstáculo de chão saltando antes do impacto', async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.state.next = 99999;
      window.state.eco = 60;
      window.usePower('passo_relampago');

      const obs = { x: window.state.rin.x + 280, y: GROUND - 55, w: 34, h: 55 };
      window.state.obs = [obs];

      let saltou = false;
      let menorY = GROUND;
      for (let i = 0; i < 180; i++) {
        window.update(STEP);
        if (!window.state.rin.onGround) saltou = true;
        if (window.state.rin.y < menorY) menorY = window.state.rin.y;
      }
      window.draw();

      return {
        saltou,
        menorY,
        ground: GROUND,
        passou: Boolean(obs.passed),
        hp: window.state.hp
      };
    });

    expect(res.saltou).toBe(true);
    expect(res.menorY).toBeLessThan(res.ground - 40);
    expect(res.passou).toBe(true);
    expect(res.hp).toBe(100);
  });

  test('09. Passo-Relâmpago desvia automaticamente de obstáculo voador abaixando sozinha', async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.state.next = 99999;
      window.state.eco = 60;
      window.usePower('passo_relampago');

      const obs = { x: window.state.rin.x + 280, y: GROUND - 76, w: 44, h: 36, fly: true };
      window.state.obs = [obs];

      let abaixou = false;
      let alturaMinima = 56;
      for (let i = 0; i < 180; i++) {
        window.update(STEP);
        if (window.state.autoDuck && window.state.rin.duck) abaixou = true;
        if (window.state.rin.h < alturaMinima) alturaMinima = window.state.rin.h;
      }

      return {
        abaixou,
        alturaMinima,
        passou: Boolean(obs.passed),
        hp: window.state.hp
      };
    });

    expect(res.abaixou).toBe(true);
    expect(res.alturaMinima).toBe(30);
    expect(res.passou).toBe(true);
    expect(res.hp).toBe(100);
  });

  test('10. Passo-Relâmpago desvia de chão e voador em velocidade máxima (900 px/s) sem dano', async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.state.next = 99999;
      window.state.speed = BAL.velMax;
      window.state.eco = 60;
      window.usePower('passo_relampago');

      const chao = { x: window.state.rin.x + 420, y: GROUND - 58, w: 34, h: 58 };
      const voador = { x: window.state.rin.x + 1150, y: GROUND - 76, w: 44, h: 36, fly: true };
      window.state.obs = [chao, voador];

      let saltou = false;
      let abaixou = false;
      for (let i = 0; i < 240; i++) {
        window.update(STEP);
        if (!window.state.rin.onGround) saltou = true;
        if (window.state.autoDuck && window.state.rin.duck) abaixou = true;
      }

      return {
        saltou,
        abaixou,
        chaoPassou: Boolean(chao.passed),
        voadorPassou: Boolean(voador.passed),
        hp: window.state.hp
      };
    });

    expect(res.saltou).toBe(true);
    expect(res.abaixou).toBe(true);
    expect(res.chaoPassou).toBe(true);
    expect(res.voadorPassou).toBe(true);
    expect(res.hp).toBe(100);
  });

  test('11. Passo-Relâmpago: colisão forçada durante o efeito não causa dano', async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.state.next = 99999;
      window.state.eco = 60;
      window.usePower('passo_relampago');

      // Coloca obstáculo diretamente sobrepondo a Rin (sem tempo de desvio)
      const obs = { x: window.state.rin.x + 4, y: GROUND - 56, w: 40, h: 56 };
      window.state.obs = [obs];

      for (let i = 0; i < 30; i++) window.update(STEP);

      return {
        mode: window.state.mode,
        hp: window.state.hp,
        inv: window.state.rin.inv,
        touched: Boolean(obs.touched)
      };
    });

    expect(res.mode).toBe('play');
    expect(res.hp).toBe(100);
    expect(res.inv).toBe(0);
    expect(res.touched).toBe(true);
  });

  // ===== GRUPO C: VIGÍLIA DE FERRO (3 casos) =====

  test('12. Vigília de Ferro custa 30 Eco, dura 6 s, dá 1 carga de atravessar e desenha alertas fora da tela', async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.state.next = 99999;

      window.state.eco = 29;
      const semEco = window.usePower('vigilia_ferro');

      window.state.eco = 40;
      const ativou = window.usePower('vigilia_ferro');
      const ecoRestante = window.state.eco;

      // Adiciona obstáculos visíveis e fora da tela (chão e voador) para exercitar drawVigilia
      window.state.obs = [
        { x: 500, y: GROUND - 45, w: 30, h: 45 },
        { x: W + 200, y: GROUND - 50, w: 30, h: 50 },
        { x: W + 450, y: GROUND - 76, w: 44, h: 36, fly: true }
      ];
      window.draw();

      return {
        semEco,
        ativou,
        ecoRestante,
        revelar: window.state.effects.revelar,
        atravessaUm: window.state.atravessaUm
      };
    });

    expect(res.semEco).toBe(false);
    expect(res.ativou).toBe(true);
    expect(res.ecoRestante).toBe(10);
    expect(res.revelar).toBe(6);
    expect(res.atravessaUm).toBe(1);
  });

  test('13. Vigília de Ferro atravessa exatamente 1 obstáculo (marca ghost sem dano) e o 2º causa dano', async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.state.next = 99999;
      window.state.eco = 40;
      window.usePower('vigilia_ferro');

      const obs1 = { x: window.state.rin.x + 40, y: GROUND - 50, w: 30, h: 50 };
      const obs2 = { x: window.state.rin.x + 180, y: GROUND - 50, w: 30, h: 50 };
      window.state.obs = [obs1, obs2];

      // Passa pelo 1º obstáculo
      for (let i = 0; i < 30; i++) window.update(STEP);
      const aposPrimeiro = {
        obs1Ghost: Boolean(obs1.ghost),
        atravessaUm: window.state.atravessaUm,
        hp: window.state.hp,
        inv: window.state.rin.inv
      };

      // Continua até colidir com o 2º obstáculo
      for (let i = 0; i < 60; i++) window.update(STEP);
      const aposSegundo = {
        obs2Dead: Boolean(obs2.dead),
        hp: window.state.hp,
        inv: window.state.rin.inv
      };

      return { aposPrimeiro, aposSegundo };
    });

    expect(res.aposPrimeiro.obs1Ghost).toBe(true);
    expect(res.aposPrimeiro.atravessaUm).toBe(0);
    expect(res.aposPrimeiro.hp).toBe(100);
    expect(res.aposPrimeiro.inv).toBe(0);
    expect(res.aposSegundo.obs2Dead).toBe(true);
    expect(res.aposSegundo.hp).toBeLessThan(100);
    expect(res.aposSegundo.inv).toBeGreaterThan(0);
  });

  test('14. Vigília de Ferro: ao expirar os 6 s sem usar, atravessaUm volta a 0 e colisão seguinte dá dano', async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.state.next = 99999;
      window.state.eco = 40;
      window.usePower('vigilia_ferro');

      // Avança 6,1 s sem obstáculos
      for (let i = 0; i < 732; i++) window.update(STEP);
      const revelarFim = window.state.effects.revelar;
      const atravessaFim = window.state.atravessaUm;

      // Colisão após expiração deve causar dano
      const obs = { x: window.state.rin.x + 30, y: GROUND - 50, w: 30, h: 50 };
      window.state.obs = [obs];
      for (let i = 0; i < 20; i++) window.update(STEP);

      return {
        revelarFim,
        atravessaFim,
        hpDepois: window.state.hp
      };
    });

    expect(res.revelarFim).toBe(0);
    expect(res.atravessaFim).toBe(0);
    expect(res.hpDepois).toBeLessThan(100);
  });

  // ===== GRUPO D: ENGASGO BLOQUEANDO TODOS OS PODERES (3 casos) =====

  test('15. Engasgo de 4 s após Turbina forte bloqueia todos os poderes de POWERS', async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.state.next = 99999;
      window.state.eco = 80;
      window.usePower('turbina_forte');

      // Avança 3,05 s para encerrar Turbina forte e entrar em engasgo
      for (let i = 0; i < 366; i++) window.update(STEP);

      // Condições ideais para qualquer poder (Eco cheio, sem cooldown, Rin no ar)
      window.state.eco = 100;
      window.state.cd.turbina = 0;
      window.state.rin.onGround = false;
      window.state.rin.usedBurst = false;

      const resultados = {};
      for (const id of Object.keys(window.POWERS)) {
        resultados[id] = window.usePower(id);
      }

      return {
        engasgado: window.state.effects.engasgado,
        estaLivre: livre(window.state),
        resultados,
        ecoIntacto: window.state.eco
      };
    });

    expect(res.engasgado).toBeGreaterThan(3.5);
    expect(res.estaLivre).toBe(false);
    for (const [id, ok] of Object.entries(res.resultados)) {
      expect(ok, `poder ${id} deve ficar bloqueado durante o engasgo`).toBe(false);
    }
    expect(res.ecoIntacto).toBe(100);
  });

  test('16. Durante o engasgo, turbinaPress é ignorado e fumaça visual é gerada sem erros', async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.state.next = 99999;
      window.state.eco = 80;
      window.usePower('turbina_forte');
      for (let i = 0; i < 366; i++) window.update(STEP);

      turbinaPress();
      const holdDuranteEngasgo = window.state.turbinaHold;

      let gerouFumaca = false;
      for (let i = 0; i < 120; i++) {
        window.update(STEP);
        if (window.state.fx.some(f => f.type === 'smoke')) gerouFumaca = true;
      }
      window.draw();

      return {
        holdDuranteEngasgo,
        gerouFumaca
      };
    });

    expect(res.holdDuranteEngasgo).toBeNull();
    expect(res.gerouFumaca).toBe(true);
  });

  test('17. Após expirar os 4 s de engasgo, todos os poderes voltam a ser utilizáveis', async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.state.next = 99999;
      window.state.eco = 80;
      window.usePower('turbina_forte');

      // 3 s de Turbina forte + 4,1 s de engasgo = 7,1 s
      for (let i = 0; i < 852; i++) window.update(STEP);

      window.state.eco = 100;
      const engasgadoFim = window.state.effects.engasgado;
      const livreDepois = livre(window.state);
      const usouVigilia = window.usePower('vigilia_ferro');
      const usouTurbina = window.usePower('turbina');

      return {
        engasgadoFim,
        livreDepois,
        usouVigilia,
        usouTurbina
      };
    });

    expect(res.engasgadoFim).toBe(0);
    expect(res.livreDepois).toBe(true);
    expect(res.usouVigilia).toBe(true);
    expect(res.usouTurbina).toBe(true);
  });

  // ===== GRUPO E: TOQUE DOS 6 BOTÕES E ZONAS DE TOQUE (6 casos) =====

  test('18. Toque no botão Turbina (toque rápido ativa dash; segurar ativa Turbina forte)', async ({ gamePage }) => {
    await gamePage.evaluate(() => {
      window.reset();
      window.state.obs = [];
      window.state.next = 99999;
      window.state.eco = 100;
    });

    // Toque rápido no botão Turbina (W-52, H-52)
    await dispatchCanvasPointer(gamePage, 'pointerdown', 960 - 52, 400 - 52, 1);
    await dispatchCanvasPointer(gamePage, 'pointerup', 960 - 52, 400 - 52, 1);

    const dashAtivou = await gamePage.evaluate(() => ({
      dash: window.state.effects.dash,
      cd: window.state.cd.turbina
    }));
    expect(dashAtivou.dash).toBeGreaterThan(0);
    expect(dashAtivou.cd).toBeGreaterThan(0);

    // Prepara estado limpo e segura botão Turbina por >= 0,5 s para Turbina forte
    await gamePage.evaluate(() => {
      window.reset();
      window.state.obs = [];
      window.state.next = 99999;
      window.state.eco = 100;
    });

    await dispatchCanvasPointer(gamePage, 'pointerdown', 960 - 52, 400 - 52, 2);
    const forteAtivou = await gamePage.evaluate(() => {
      for (let i = 0; i < 66; i++) window.update(STEP);
      return {
        atravessa: window.state.effects.atravessa,
        turbinaForteAtivo: window.state.turbinaForteAtivo
      };
    });
    await dispatchCanvasPointer(gamePage, 'pointerup', 960 - 52, 400 - 52, 2);

    expect(forteAtivou.atravessa).toBeGreaterThan(2);
    expect(forteAtivou.turbinaForteAtivo).toBe(true);
  });

  test('19. Toque no botão Estrondo (no ar) aciona o poder e desconta 35 Eco', async ({ gamePage }) => {
    const pt = await logicalToClient(gamePage, 960 - 52, 400 - 142);

    await gamePage.evaluate(() => {
      window.reset();
      window.state.obs = [];
      window.state.next = 99999;
      window.state.eco = 80;
      // Coloca Rin no ar imediatamente antes do clique no botão
      pressJump();
      window.update(STEP);
    });

    await gamePage.mouse.click(pt.x, pt.y);

    const res = await gamePage.evaluate(() => ({
      usedBurst: window.state.rin.usedBurst,
      burst: window.state.rin.burst,
      eco: window.state.eco
    }));

    expect(res.usedBurst).toBe(true);
    expect(res.burst).toBe(true);
    expect(res.eco).toBeLessThanOrEqual(46);
  });

  test('20. Toque no botão Cúpula do Instante ativa o escudo de 4 s', async ({ gamePage }) => {
    await gamePage.evaluate(() => {
      window.reset();
      window.state.obs = [];
      window.state.next = 99999;
      window.state.eco = 80;
    });

    const pt = await logicalToClient(gamePage, 960 - 52, 400 - 232);
    await gamePage.mouse.click(pt.x, pt.y);

    const res = await gamePage.evaluate(() => ({
      escudo: window.state.effects.escudo,
      eco: window.state.eco
    }));

    expect(res.escudo).toBeGreaterThan(3);
    expect(res.eco).toBeLessThanOrEqual(41);
  });

  test('21. Toque no botão Oito Brasas ativa invencibilidade e multiplicador 2×', async ({ gamePage }) => {
    await gamePage.evaluate(() => {
      window.reset();
      window.state.obs = [];
      window.state.next = 99999;
      window.state.eco = 90;
    });

    const pt = await logicalToClient(gamePage, 960 - 142, 400 - 50);
    await gamePage.mouse.click(pt.x, pt.y);

    const res = await gamePage.evaluate(() => ({
      oito_brasas: window.state.effects.oito_brasas,
      invencivel: window.state.effects.invencivel,
      mult: window.worldMult(window.state)
    }));

    expect(res.oito_brasas).toBeGreaterThan(4);
    expect(res.invencivel).toBeGreaterThan(4);
    expect(res.mult).toBe(2);
  });

  test('22. Toque nos botões Passo-Relâmpago e Vigília de Ferro ativa ambos os poderes com precisão', async ({ gamePage }) => {
    await gamePage.evaluate(() => {
      window.reset();
      window.state.obs = [];
      window.state.next = 99999;
      window.state.eco = 100;
    });

    const ptPassoRelampago = await logicalToClient(gamePage, 960 - 232, 400 - 50);
    await gamePage.mouse.click(ptPassoRelampago.x, ptPassoRelampago.y);

    const ptVigiliaFerro = await logicalToClient(gamePage, 960 - 322, 400 - 50);
    await gamePage.mouse.click(ptVigiliaFerro.x, ptVigiliaFerro.y);

    const res = await gamePage.evaluate(() => ({
      autoDesvio: window.state.effects.autoDesvio,
      revelar: window.state.effects.revelar,
      atravessaUm: window.state.atravessaUm
    }));

    expect(res.autoDesvio).toBeGreaterThan(3);
    expect(res.revelar).toBeGreaterThan(5);
    expect(res.atravessaUm).toBe(1);
  });

  test('23. Zonas de toque (pular à esquerda, abaixar à direita sem acionar botão e multitouch)', async ({ gamePage }) => {
    await gamePage.evaluate(() => {
      window.reset();
      window.state.obs = [];
      window.state.next = 99999;
      window.state.eco = 100;
    });

    // Metade direita fora dos botões -> abaixar sem gastar Eco
    await dispatchCanvasPointer(gamePage, 'pointerdown', 600, 120, 1);
    const abaixou = await gamePage.evaluate(() => {
      window.update(STEP);
      return {
        inputDuck: window.input.duck,
        rinDuck: window.state.rin.duck,
        eco: window.state.eco
      };
    });
    expect(abaixou.inputDuck).toBe(true);
    expect(abaixou.rinDuck).toBe(true);
    expect(abaixou.eco).toBeGreaterThanOrEqual(99);

    // Multitouch: enquanto dedo 1 segura abaixar, dedo 2 ativa Vigília de Ferro
    await dispatchCanvasPointer(gamePage, 'pointerdown', 960 - 322, 400 - 50, 2);
    await dispatchCanvasPointer(gamePage, 'pointerup', 960 - 322, 400 - 50, 2);
    const multitouch = await gamePage.evaluate(() => ({
      inputDuck: window.input.duck,
      revelar: window.state.effects.revelar
    }));
    expect(multitouch.inputDuck).toBe(true);
    expect(multitouch.revelar).toBeGreaterThan(5);

    // Solta dedo 1 -> para de abaixar
    await dispatchCanvasPointer(gamePage, 'pointerup', 600, 120, 1);
    const soltouDuck = await gamePage.evaluate(() => window.input.duck);
    expect(soltouDuck).toBe(false);

    // Metade esquerda -> pular
    await dispatchCanvasPointer(gamePage, 'pointerdown', 200, 200, 3);
    const pulou = await gamePage.evaluate(() => ({
      onGround: window.state.rin.onGround,
      vy: window.state.rin.vy
    }));
    await dispatchCanvasPointer(gamePage, 'pointerup', 200, 200, 3);
    expect(pulou.onGround).toBe(false);
    expect(pulou.vy).toBeLessThan(0);
  });

  // ===== GRUPO F: PARTIDA SEM INPUT ATÉ GAME OVER (1 caso) =====

  test('24. Partida sem nenhum input termina em game over e reinicia com Espaço após 0,4 s', async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.input.duck = false;

      // Simula até 120 s de partida real sem nenhum comando do jogador
      let passos = 0;
      const maxPassos = 120 * 120;
      while (window.state.mode === 'play' && passos < maxPassos) {
        window.update(STEP);
        passos++;
      }

      const tempoAteOver = window.state.t;
      const modeOver = window.state.mode;
      const hpOver = window.state.hp;
      const scoreOver = window.state.score;

      // Avança 0,5 s na tela de game over para liberar o reinício
      for (let i = 0; i < 60; i++) window.update(STEP);
      window.draw();

      return {
        modeOver,
        hpOver,
        scoreOver,
        tempoAteOver,
        overT: window.state.overT
      };
    });

    expect(res.modeOver).toBe('over');
    expect(res.hpOver).toBe(0);
    expect(res.scoreOver).toBeGreaterThan(0);
    expect(res.tempoAteOver).toBeGreaterThan(0);
    expect(res.overT).toBeGreaterThan(0.4);

    // Reinicia com Espaço
    await gamePage.keyboard.press('Space');
    const reiniciou = await gamePage.evaluate(() => ({
      mode: window.state.mode,
      hp: window.state.hp,
      lockedHP: window.state.lockedHP
    }));

    expect(reiniciou.mode).toBe('play');
    expect(reiniciou.hp).toBe(100);
    expect(reiniciou.lockedHP).toBe(false);
  });
});
