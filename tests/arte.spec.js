'use strict';

const { test, expect } = require('./fixtures');

test.describe('Arte e sprites originais v1 — carregamento, manifest, renderização e cache', () => {
  test('01. Carrega todas as imagens de assets/manifest.json sem erro 404 e valida dimensões exatas', async ({ page }) => {
    const consoleErrors = [];
    const pageErrors = [];
    const imageResponses = [];

    page.on('console', msg => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', err => {
      pageErrors.push(err.stack || err.message || String(err));
    });
    page.on('response', res => {
      if (res.url().endsWith('.png')) {
        imageResponses.push({ url: res.url(), status: res.status() });
      }
    });

    await page.goto('/', { waitUntil: 'load' });
    await page.waitForFunction(() => typeof window.SPRITES === 'object' && window.SPRITES !== null);

    const spriteStatus = await page.evaluate(() => window.SPRITES.whenReady());
    expect(spriteStatus.pending).toBe(0);
    expect(spriteStatus.failed).toEqual([]);
    expect(spriteStatus.inconsistent).toEqual([]);
    expect(spriteStatus.ready).toBe(true);
    expect(spriteStatus.loaded).toBe(spriteStatus.total);
    expect(spriteStatus.total).toBeGreaterThanOrEqual(55);

    // Nenhuma requisição de PNG pode ter retornado 404 ou erro HTTP
    expect(imageResponses.length).toBeGreaterThanOrEqual(55);
    const failedHttp = imageResponses.filter(r => r.status !== 200);
    expect(failedHttp).toEqual([]);

    // Confere cada entrada de assets/manifest.json (incluindo ícones PWA) via HTTP 200 e compara com SPRITES
    const manifestCheck = await page.evaluate(async () => {
      const resp = await fetch('assets/manifest.json');
      const manifest = await resp.json();
      const iconErrors = [];
      const mismatches = [];
      const spriteByFile = new Map(
        Object.values(window.SPRITES.specs).map(spec => [spec.arquivo, spec])
      );

      for (const item of manifest.arquivos) {
        const r = await fetch(item.arquivo);
        if (r.status !== 200) {
          iconErrors.push({ arquivo: item.arquivo, status: r.status });
        }
        if (item.arquivo.startsWith('assets/icones/')) continue;
        const spec = spriteByFile.get(item.arquivo);
        if (!spec) {
          mismatches.push({ arquivo: item.arquivo, motivo: 'ausente em SPRITES' });
          continue;
        }
        const ok =
          spec.quadro[0] === item.quadro[0] &&
          spec.quadro[1] === item.quadro[1] &&
          spec.quadros === item.quadros &&
          spec.folha[0] === item.folha[0] &&
          spec.folha[1] === item.folha[1] &&
          spec.pivo[0] === item.pivo[0] &&
          spec.pivo[1] === item.pivo[1];
        if (!ok) {
          mismatches.push({ arquivo: item.arquivo, motivo: 'metadados divergentes' });
        }
      }

      return {
        versao: manifest.versao_arte,
        status: manifest.status,
        totalArquivos: manifest.arquivos.length,
        iconErrors,
        mismatches,
        title: document.title
      };
    });

    expect(manifestCheck.totalArquivos).toBe(57);
    expect(manifestCheck.iconErrors).toEqual([]);
    expect(manifestCheck.mismatches).toEqual([]);
    expect(manifestCheck.status.toLowerCase()).not.toContain('proposta aguardando aprovação');
    expect(manifestCheck.versao.toLowerCase()).not.toContain('proposta');
    expect(manifestCheck.title.toLowerCase()).not.toContain('protótipo');
    expect(manifestCheck.title.toLowerCase()).not.toContain('proposta');

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('02. Renderiza todos os estados da Rin, obstáculos, orbes, cenário, botões e colossos mantendo hitboxes e física intactas', async ({ gamePage }) => {
    await gamePage.evaluate(() => window.SPRITES.whenReady());

    const res = await gamePage.evaluate(() => {
      // Tela inicial (rin_parada + cenário + Maré)
      window.draw();

      const canvasStyle = getComputedStyle(window.cv).imageRendering;
      const smoothingDepoisDraw = window.cv.getContext('2d').imageSmoothingEnabled;

      // Inicia partida e testa estados da Rin
      window.reset();
      window.state.eco = 100;
      window.state.next = 99999;

      // Corrida normal
      for (let i = 0; i < 12; i++) window.update(STEP);
      const hitboxEmPe = { w: window.state.rin.w, h: window.state.rin.h };
      window.draw();

      // Pulo (subida, ápice, queda) e aterrissagem
      pressJump();
      window.update(STEP);
      window.draw(); // subida
      window.state.rin.vy = 0;
      window.draw(); // ápice
      window.state.rin.vy = 350;
      window.draw(); // queda
      for (let i = 0; i < 120 && !window.state.rin.onGround; i++) window.update(STEP);
      const aterrisou = window.state.rin.onGround;
      window.draw(); // aterrissar

      // Abaixar (entrada e ciclo)
      window.input.duck = true;
      for (let i = 0; i < 20; i++) window.update(STEP);
      const hitboxAbaixada = { w: window.state.rin.w, h: window.state.rin.h };
      window.draw();
      window.input.duck = false;
      window.update(STEP);

      // Pose de poder + destruição de muralha (Estrondo)
      window.state.obs = [
        { x: 220, y: GROUND - 40, w: 40, h: 40, visual: 'muralha' }
      ];
      pressJump();
      window.update(STEP);
      const usouEstrondo = window.usePower('estrondo');
      const temFxQuebra = window.state.fx.some(f => f.type === 'sprite_fx' && f.sprite === 'obstaculo_muralha_quebra');
      window.draw();

      // Coleta de orbe -> gera sprite_fx orbe_eco_coleta
      window.reset();
      window.state.next = 99999;
      window.state.orbs = [{ x: window.state.rin.x + 16, y: window.state.rin.y - 24 }];
      window.update(STEP);
      const temFxOrbe = window.state.fx.some(f => f.type === 'sprite_fx' && f.sprite === 'orbe_eco_coleta');
      window.draw();

      // Todos os tipos de obstáculos simultâneos na tela
      window.state.obs = [
        { x: 260, y: GROUND - 40, w: 40, h: 40, visual: 'muralha' },
        { x: 330, y: GROUND - 36, w: 50, h: 36, visual: 'carroca' },
        { x: 400, y: GROUND - 36, w: 32, h: 36, visual: 'lesma' },
        { x: 450, y: GROUND - 36, w: 32, h: 36, visual: 'sapo' },
        { x: 500, y: GROUND - 76, w: 44, h: 36, fly: true, visual: 'mariposa' },
        { x: 560, y: GROUND - 76, w: 44, h: 36, fly: true, visual: 'viga' },
        { x: 640, y: GROUND - 22, w: 52, h: 22, tipo: 'espinhos' },
        { x: 710, y: GROUND - 22, w: 76, h: 22, tipo: 'espinhos' },
        { x: 200, y: GROUND - 8, w: 58, h: H - GROUND + 8, tipo: 'buraco' },
        { x: 800, y: GROUND - 8, w: 80, h: H - GROUND + 8, tipo: 'buraco' },
        { x: 480, y: GROUND - 42, w: 40, h: 42, tipo: 'colosso_bloco', colosso: true },
        { x: 530, y: GROUND - 36, w: 48, h: 36, tipo: 'colosso_pata', colosso: true }
      ];
      window.state.orbs = [{ x: 310, y: GROUND - 110 }];
      window.draw();

      // Dano na Rin
      window.state.rin.hurtT = 0.04;
      window.draw();
      window.state.rin.hurtT = 0.14;
      window.draw();

      // Renderiza os 3 colossos ativos em parado, aviso (telegrafia) e dano
      for (const id of ['emparedado', 'arrastao', 'rasga_chao']) {
        window.spawnColosso(id, true);
        const c = window.state.colosso;
        c.fase = 'luta';
        c.x = c.baseX;
        c.atkEstado = 'espera';
        c.hitFlash = 0;
        window.draw(); // parado
        c.atkEstado = 'telegrafia';
        c.atkTimer = BAL.colossoTelegrafia * 0.4;
        window.draw(); // aviso
        c.hitFlash = 0.4;
        window.draw(); // dano quadro 0
        c.hitFlash = 0.2;
        window.draw(); // dano quadro 1
      }

      // Game over (rin_gameover + Maré avançando)
      window.state.mode = 'over';
      window.state.overT = 0.35;
      window.draw();

      // Verifica se o canvas recebeu pixels válidos
      const px = window.cv.getContext('2d').getImageData(
        Math.floor(window.cv.width / 2),
        Math.floor(window.cv.height / 2),
        1,
        1
      ).data;

      return {
        canvasStyle,
        smoothingDepoisDraw,
        hitboxEmPe,
        hitboxAbaixada,
        aterrisou,
        usouEstrondo,
        temFxQuebra,
        temFxOrbe,
        step: STEP,
        grav: GRAV,
        jumpV: JUMP_V,
        br: BR,
        btnsCount: BTNS.length,
        pixelAlpha: px[3]
      };
    });

    expect(res.smoothingDepoisDraw).toBe(false);
    expect(res.hitboxEmPe).toEqual({ w: 34, h: 56 });
    expect(res.hitboxAbaixada).toEqual({ w: 34, h: 30 });
    expect(res.aterrisou).toBe(true);
    expect(res.usouEstrondo).toBe(true);
    expect(res.temFxQuebra).toBe(true);
    expect(res.temFxOrbe).toBe(true);
    expect(res.step).toBeCloseTo(1 / 120, 10);
    expect(res.grav).toBe(2600);
    expect(res.jumpV).toBe(-820);
    expect(res.br).toBe(42);
    expect(res.btnsCount).toBe(7);
    expect(res.pixelAlpha).toBe(255);
  });

  test('03. sw.js está em rin-v10+ e lista js/sprites.js, assets/manifest.json e todas as imagens do manifest', async ({ gamePage }) => {
    const info = await gamePage.evaluate(async () => {
      const [swResp, manResp] = await Promise.all([
        fetch('sw.js'),
        fetch('assets/manifest.json')
      ]);
      const swText = await swResp.text();
      const manifest = await manResp.json();
      const match = swText.match(/const C = 'rin-v(\d+)';/);
      const missingInCache = [];
      for (const item of manifest.arquivos) {
        if (!swText.includes("'./" + item.arquivo + "'")) {
          missingInCache.push(item.arquivo);
        }
      }
      return {
        versaoCache: match ? Number(match[1]) : 0,
        temSpritesJs: swText.includes("'./js/sprites.js'"),
        temManifestJson: swText.includes("'./assets/manifest.json'"),
        missingInCache
      };
    });

    expect(info.versaoCache).toBeGreaterThanOrEqual(10);
    expect(info.temSpritesJs).toBe(true);
    expect(info.temManifestJson).toBe(true);
    expect(info.missingInCache).toEqual([]);
  });
});
