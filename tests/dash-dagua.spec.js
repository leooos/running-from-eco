'use strict';

const { test, expect, logicalToClient, dispatchCanvasPointer } = require('./fixtures');

test.describe("Prancha d'Água (prancha_dagua) — poder, obstáculos, engasgo, teclado e toque", () => {
  test("01. Prancha d'Água: registro em POWERS, nome aprovado, custo de Eco, duração e bloqueio enquanto ativo", async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.state.next = 99999;

      const poder = window.POWERS.prancha_dagua;
      const custo = BAL.prancha_daguaCusto;
      const duracao = BAL.prancha_daguaDur;

      // Sem Eco suficiente não ativa
      window.state.eco = custo - 1;
      const semEco = window.usePower('prancha_dagua');

      // Com Eco suficiente ativa e desconta Eco
      window.state.eco = custo + 15;
      const ecoAntes = window.state.eco;
      const ativou = window.usePower('prancha_dagua');
      const ecoDepois = window.state.eco;
      const timerInicial = window.state.effects.prancha_dagua;

      // Não pode reativar enquanto já está ativo
      window.state.eco = 100;
      const reativouDurante = window.usePower('prancha_dagua');

      // Avança até expirar o efeito
      const passos = Math.ceil((duracao + 0.1) / STEP);
      for (let i = 0; i < passos; i++) window.update(STEP);
      const timerExpirado = window.state.effects.prancha_dagua;
      const reativouDepois = window.usePower('prancha_dagua');

      return {
        nome: poder.nome,
        custo,
        duracao,
        semEco,
        ativou,
        ecoGasto: Math.round(ecoAntes - ecoDepois),
        timerInicial,
        reativouDurante,
        timerExpirado,
        reativouDepois
      };
    });

    expect(res.nome).toBe("Prancha d'Água");
    expect(res.custo).toBeGreaterThan(0);
    expect(res.duracao).toBeGreaterThan(0);
    expect(res.semEco).toBe(false);
    expect(res.ativou).toBe(true);
    expect(res.ecoGasto).toBe(res.custo);
    expect(res.timerInicial).toBeCloseTo(res.duracao, 5);
    expect(res.reativouDurante).toBe(false);
    expect(res.timerExpirado).toBe(0);
    expect(res.reativouDepois).toBe(true);
  });

  test("02. Caminho feliz: com Prancha d'Água ativo, Rin atravessa buraco sem sofrer dano", async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.state.next = 99999;
      window.state.eco = 100;

      const ativou = window.usePower('prancha_dagua');
      const buraco = { x: window.state.rin.x + 60, y: GROUND - 8, w: 72, h: H - GROUND + 8, tipo: 'buraco' };
      window.state.obs = [buraco];

      for (let i = 0; i < 90; i++) {
        window.update(STEP);
        if (i === 25) window.draw();
      }

      return {
        ativou,
        mode: window.state.mode,
        hp: window.state.hp,
        inv: window.state.rin.inv,
        surfed: Boolean(buraco.surfed),
        passed: Boolean(buraco.passed),
        dead: Boolean(buraco.dead)
      };
    });

    expect(res.ativou).toBe(true);
    expect(res.mode).toBe('play');
    expect(res.hp).toBe(100);
    expect(res.inv).toBe(0);
    expect(res.surfed).toBe(true);
    expect(res.passed).toBe(true);
    expect(res.dead).toBe(false);
  });

  test("03. Caminho feliz: com Prancha d'Água ativo, Rin atravessa espinhos sem sofrer dano", async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.state.next = 99999;
      window.state.eco = 100;

      const ativou = window.usePower('prancha_dagua');
      const espinhos = { x: window.state.rin.x + 60, y: GROUND - 22, w: 68, h: 22, tipo: 'espinhos' };
      window.state.obs = [espinhos];

      for (let i = 0; i < 90; i++) {
        window.update(STEP);
        if (i === 25) window.draw();
      }

      return {
        ativou,
        mode: window.state.mode,
        hp: window.state.hp,
        inv: window.state.rin.inv,
        surfed: Boolean(espinhos.surfed),
        passed: Boolean(espinhos.passed)
      };
    });

    expect(res.ativou).toBe(true);
    expect(res.mode).toBe('play');
    expect(res.hp).toBe(100);
    expect(res.inv).toBe(0);
    expect(res.surfed).toBe(true);
    expect(res.passed).toBe(true);
  });

  test("04. Sem Prancha d'Água, buraco e espinhos causam dano e derrubam a Rin com vida em 1%", async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      // Dano em buraco sem poder
      window.reset();
      window.state.next = 99999;
      const buraco = { x: window.state.rin.x + 40, y: GROUND - 8, w: 72, h: H - GROUND + 8, tipo: 'buraco' };
      window.state.obs = [buraco];
      for (let i = 0; i < 40; i++) window.update(STEP);
      const hpAposBuraco = window.state.hp;
      const invAposBuraco = window.state.rin.inv;

      // Dano em espinhos sem poder
      window.reset();
      window.state.next = 99999;
      const espinhos = { x: window.state.rin.x + 40, y: GROUND - 22, w: 68, h: 22, tipo: 'espinhos' };
      window.state.obs = [espinhos];
      for (let i = 0; i < 40; i++) window.update(STEP);
      const hpAposEspinhos = window.state.hp;
      const invAposEspinhos = window.state.rin.inv;

      // Buraco com vida travada em 1% -> game over
      window.reset();
      window.state.next = 99999;
      window.state.lockedHP = true;
      window.state.hp = 1;
      window.state.obs = [{ x: window.state.rin.x + 30, y: GROUND - 8, w: 72, h: H - GROUND + 8, tipo: 'buraco' }];
      for (let i = 0; i < 30; i++) {
        window.update(STEP);
        if (window.state.mode === 'over') break;
      }

      return {
        hpAposBuraco,
        invAposBuraco,
        hpAposEspinhos,
        invAposEspinhos,
        modeFatal: window.state.mode,
        hpFatal: window.state.hp
      };
    });

    expect(res.hpAposBuraco).toBeLessThan(100);
    expect(res.invAposBuraco).toBeGreaterThan(0);
    expect(res.hpAposEspinhos).toBeLessThan(100);
    expect(res.invAposEspinhos).toBeGreaterThan(0);
    expect(res.modeFatal).toBe('over');
    expect(res.hpFatal).toBe(0);
  });

  test("05. Prancha d'Água não anula dano de obstáculos comuns de chão nem voadores", async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.state.next = 99999;
      window.state.eco = 100;
      window.usePower('prancha_dagua');

      window.state.obs = [{ x: window.state.rin.x + 30, y: GROUND - 50, w: 32, h: 50 }];
      for (let i = 0; i < 30; i++) window.update(STEP);
      const hpAposParede = window.state.hp;

      window.reset();
      window.state.next = 99999;
      window.state.eco = 100;
      window.usePower('prancha_dagua');

      window.state.obs = [{ x: window.state.rin.x + 30, y: GROUND - 76, w: 44, h: 36, fly: true }];
      for (let i = 0; i < 30; i++) window.update(STEP);
      const hpAposVoador = window.state.hp;

      return { hpAposParede, hpAposVoador };
    });

    expect(res.hpAposParede).toBeLessThan(100);
    expect(res.hpAposVoador).toBeLessThan(100);
  });

  test("06. Engasgo da Turbina forte bloqueia Prancha d'Água via API, teclado e toque até expirar", async ({ gamePage }) => {
    await gamePage.evaluate(() => {
      window.reset();
      window.state.next = 99999;
      window.state.eco = 80;
      window.usePower('turbina_forte');
      // Avança 3,05 s para entrar nos 4 s de engasgo
      for (let i = 0; i < 366; i++) window.update(STEP);
      window.state.eco = 100;
    });

    // Tentativa via API
    const viaApi = await gamePage.evaluate(() => ({
      engasgado: window.state.effects.engasgado,
      canUse: window.POWERS.prancha_dagua.canUse(window.state),
      usou: window.usePower('prancha_dagua'),
      eco: window.state.eco
    }));
    expect(viaApi.engasgado).toBeGreaterThan(3.5);
    expect(viaApi.canUse).toBe(false);
    expect(viaApi.usou).toBe(false);
    expect(viaApi.eco).toBe(100);

    // Tentativa via teclado (D) e toque no botão durante o engasgo
    await gamePage.keyboard.press('KeyD');
    const ptBtn = await logicalToClient(gamePage, 960 - 412, 400 - 50);
    await gamePage.mouse.click(ptBtn.x, ptBtn.y);

    const aposBloqueio = await gamePage.evaluate(() => ({
      ativo: window.state.effects.prancha_dagua,
      eco: window.state.eco
    }));
    expect(aposBloqueio.ativo).toBe(0);
    expect(aposBloqueio.eco).toBeGreaterThanOrEqual(99);

    // Após expirar os 4 s de engasgo, volta a funcionar
    const aposEngasgo = await gamePage.evaluate(() => {
      for (let i = 0; i < 492; i++) window.update(STEP);
      window.state.eco = 100;
      const usou = window.usePower('prancha_dagua');
      return {
        engasgado: window.state.effects.engasgado,
        usou,
        ativo: window.state.effects.prancha_dagua
      };
    });
    expect(aposEngasgo.engasgado).toBe(0);
    expect(aposEngasgo.usou).toBe(true);
    expect(aposEngasgo.ativo).toBeCloseTo(3.5, 5);
  });

  test("07. Atalhos de teclado (D e N) ativam a Prancha d'Água", async ({ gamePage }) => {
    await gamePage.evaluate(() => {
      window.reset();
      window.state.obs = [];
      window.state.next = 99999;
      window.state.eco = 100;
    });

    await gamePage.keyboard.press('KeyD');
    const aposD = await gamePage.evaluate(() => ({
      dur: window.state.effects.prancha_dagua,
      eco: window.state.eco
    }));
    expect(aposD.dur).toBeGreaterThan(3);
    expect(aposD.eco).toBeLessThanOrEqual(76);

    await gamePage.evaluate(() => {
      window.reset();
      window.state.obs = [];
      window.state.next = 99999;
      window.state.eco = 100;
    });

    await gamePage.keyboard.press('KeyN');
    const aposN = await gamePage.evaluate(() => ({
      dur: window.state.effects.prancha_dagua,
      eco: window.state.eco
    }));
    expect(aposN.dur).toBeGreaterThan(3);
    expect(aposN.eco).toBeLessThanOrEqual(76);
  });

  test("08. Toque no botão Prancha d'Água funciona, respeita o layout em L sem sobreposição e preserva a zona de abaixar", async ({ gamePage }) => {
    const layout = await gamePage.evaluate(() => {
      const btnAgua = BTNS.find(b => b.id === 'prancha_dagua');
      let minDist = Infinity;
      for (let i = 0; i < BTNS.length; i++) {
        for (let j = i + 1; j < BTNS.length; j++) {
          const d = Math.hypot(BTNS[i].x - BTNS[j].x, BTNS[i].y - BTNS[j].y);
          if (d < minDist) minDist = d;
        }
      }
      return {
        total: BTNS.length,
        br: BR,
        btnAgua,
        minDist,
        dentroMetadeDireita: Boolean(btnAgua && btnAgua.x - (BR + 6) > W / 2)
      };
    });

    expect(layout.total).toBe(7);
    expect(layout.br).toBe(42);
    expect(layout.btnAgua).toBeTruthy();
    expect(layout.minDist).toBeGreaterThan(layout.br * 2);
    expect(layout.dentroMetadeDireita).toBe(true);

    // Zona de abaixar na metade direita acima dos botões não aciona Prancha d'Água
    await gamePage.evaluate(() => {
      window.reset();
      window.state.obs = [];
      window.state.next = 99999;
      window.state.eco = 100;
    });

    await dispatchCanvasPointer(gamePage, 'pointerdown', 550, 180, 1);
    const duckSemPoder = await gamePage.evaluate(() => {
      window.update(STEP);
      return {
        inputDuck: window.input.duck,
        rinDuck: window.state.rin.duck,
        prancha: window.state.effects.prancha_dagua,
        eco: window.state.eco
      };
    });
    expect(duckSemPoder.inputDuck).toBe(true);
    expect(duckSemPoder.rinDuck).toBe(true);
    expect(duckSemPoder.prancha).toBe(0);
    expect(duckSemPoder.eco).toBeGreaterThanOrEqual(99);

    // Multitouch: dedo 2 toca o botão Prancha d'Água enquanto dedo 1 segura abaixar
    await dispatchCanvasPointer(gamePage, 'pointerdown', layout.btnAgua.x, layout.btnAgua.y, 2);
    await dispatchCanvasPointer(gamePage, 'pointerup', layout.btnAgua.x, layout.btnAgua.y, 2);
    await dispatchCanvasPointer(gamePage, 'pointerup', 550, 180, 1);

    const aposToque = await gamePage.evaluate(() => ({
      prancha: window.state.effects.prancha_dagua,
      eco: window.state.eco,
      inputDuck: window.input.duck
    }));
    expect(aposToque.prancha).toBeGreaterThan(3);
    expect(aposToque.eco).toBeLessThanOrEqual(76);
    expect(aposToque.inputDuck).toBe(false);
  });

  test("09. spawn gera buracos e espinhos naturalmente e draw renderiza tela inicial, água e alertas sem erros", async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      // Renderiza tela inicial
      window.reset();
      window.state.mode = 'start';
      window.draw();

      // Gera vários obstáculos via spawn
      window.reset();
      window.state.score = 250;
      const tipos = { buraco: 0, espinhos: 0, fly: 0, chao: 0 };
      for (let i = 0; i < 120; i++) {
        window.state.obs = [];
        spawn(window.state);
        const o = window.state.obs[0];
        if (o.fly) tipos.fly++;
        else if (o.tipo === 'buraco') tipos.buraco++;
        else if (o.tipo === 'espinhos') tipos.espinhos++;
        else tipos.chao++;
      }

      // Renderiza cenário com todos os tipos + Prancha d'Água + Vigília de Ferro
      window.state.eco = 100;
      window.usePower('prancha_dagua');
      window.usePower('vigilia_ferro');
      window.state.obs = [
        { x: 240, y: GROUND - 8, w: 72, h: H - GROUND + 8, tipo: 'buraco' },
        { x: 420, y: GROUND - 22, w: 64, h: 22, tipo: 'espinhos' },
        { x: W + 180, y: GROUND - 8, w: 68, h: H - GROUND + 8, tipo: 'buraco' },
        { x: W + 360, y: GROUND - 22, w: 60, h: 22, tipo: 'espinhos' }
      ];
      window.draw();

      return tipos;
    });

    expect(res.buraco).toBeGreaterThan(0);
    expect(res.espinhos).toBeGreaterThan(0);
    expect(res.fly).toBeGreaterThan(0);
    expect(res.chao).toBeGreaterThan(0);
  });
});
