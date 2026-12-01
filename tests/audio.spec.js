'use strict';

const { test, expect, logicalToClient, dispatchCanvasPointer } = require('./fixtures');

test.describe('Áudio sintetizado (WebAudio), fallback de autoplay, pausa e controle de mute', () => {
  test('01. Expõe window.audio, não cria AudioContext antes do primeiro gesto e desbloqueia ao interagir', async ({ gamePage }) => {
    const inicial = await gamePage.evaluate(() => ({
      temAudio: typeof window.audio === 'object' && window.audio !== null,
      unlocked: window.audio.isUnlocked(),
      ctxState: window.audio.getContextState(),
      musicPlaying: window.audio.isMusicPlaying(),
      muted: window.audio.isMuted(),
      sfxNames: window.audio.SFX_NAMES,
      stingerNames: window.audio.STINGER_NAMES,
      powerIds: Object.keys(window.POWERS)
    }));

    expect(inicial.temAudio).toBe(true);
    expect(inicial.unlocked).toBe(false);
    expect(inicial.ctxState).toBe('uninitialized');
    expect(inicial.musicPlaying).toBe(false);
    expect(inicial.muted).toBe(false);
    expect(inicial.stingerNames).toEqual(expect.arrayContaining(['inicio', 'dano', 'game_over']));
    expect(inicial.sfxNames).toEqual(expect.arrayContaining(['pulo', 'orbe', ...inicial.powerIds]));

    // Primeiro gesto (Espaço) inicia o jogo e desbloqueia o áudio
    await gamePage.keyboard.press('Space');
    await gamePage.waitForFunction(() => window.state.mode === 'play');

    const aposGesto = await gamePage.evaluate(() => ({
      unlocked: window.audio.isUnlocked(),
      ctxState: window.audio.getContextState(),
      mode: window.state.mode
    }));

    expect(aposGesto.mode).toBe('play');
    expect(aposGesto.unlocked).toBe(true);
    expect(['running', 'suspended']).toContain(aposGesto.ctxState);
  });

  test('02. Controle de mute via tecla M e botão na HUD persiste em localStorage após reload', async ({ gamePage }) => {
    await gamePage.evaluate(() => {
      localStorage.removeItem('rin_muted');
      window.audio.setMuted(false);
    });

    // Tecla M ativa mudo e grava rin_muted = '1'
    await gamePage.keyboard.press('KeyM');
    const aposM = await gamePage.evaluate(() => ({
      muted: window.audio.isMuted(),
      stored: localStorage.getItem('rin_muted'),
      mode: window.state.mode
    }));
    expect(aposM.muted).toBe(true);
    expect(aposM.stored).toBe('1');
    expect(aposM.mode).toBe('start');

    // Recarrega a página e confirma persistência do estado mudo
    await gamePage.reload({ waitUntil: 'load' });
    await gamePage.waitForFunction(() => Boolean(window.state && window.audio && window.MUTE_BTN));

    const aposReloadMudo = await gamePage.evaluate(() => {
      window.draw();
      return {
        muted: window.audio.isMuted(),
        stored: localStorage.getItem('rin_muted'),
        unlocked: window.audio.isUnlocked()
      };
    });
    expect(aposReloadMudo.muted).toBe(true);
    expect(aposReloadMudo.stored).toBe('1');
    expect(aposReloadMudo.unlocked).toBe(false);

    // Clique no botão de mute na HUD (na tela inicial) desmuta sem iniciar o jogo
    const centro = await gamePage.evaluate(() => ({
      x: window.MUTE_BTN.x + window.MUTE_BTN.w / 2,
      y: window.MUTE_BTN.y + window.MUTE_BTN.h / 2
    }));
    const pt = await logicalToClient(gamePage, centro.x, centro.y);
    await gamePage.mouse.click(pt.x, pt.y);

    const aposClique = await gamePage.evaluate(() => ({
      muted: window.audio.isMuted(),
      stored: localStorage.getItem('rin_muted'),
      mode: window.state.mode
    }));
    expect(aposClique.muted).toBe(false);
    expect(aposClique.stored).toBe('0');
    expect(aposClique.mode).toBe('start');

    // Recarrega novamente e confirma que permanece desmutado
    await gamePage.reload({ waitUntil: 'load' });
    await gamePage.waitForFunction(() => Boolean(window.state && window.audio));
    const aposReloadSom = await gamePage.evaluate(() => ({
      muted: window.audio.isMuted(),
      stored: localStorage.getItem('rin_muted')
    }));
    expect(aposReloadSom.muted).toBe(false);
    expect(aposReloadSom.stored).toBe('0');
  });

  test('03. Botão de mute não altera os 7 botões de poder e alterna som em partida sem pular ou abaixar', async ({ gamePage }) => {
    const layout = await gamePage.evaluate(() => {
      const m = window.MUTE_BTN;
      const pad = m.pad || 0;
      let sobrepoe = false;
      for (const b of BTNS) {
        const cx = Math.max(m.x - pad, Math.min(b.x, m.x + m.w + pad));
        const cy = Math.max(m.y - pad, Math.min(b.y, m.y + m.h + pad));
        const dist = Math.hypot(b.x - cx, b.y - cy);
        if (dist <= BR + 6) sobrepoe = true;
      }
      return {
        totalPoderes: BTNS.length,
        br: BR,
        sobrepoe,
        centro: { x: m.x + m.w / 2, y: m.y + m.h / 2 }
      };
    });

    expect(layout.totalPoderes).toBe(7);
    expect(layout.br).toBe(42);
    expect(layout.sobrepoe).toBe(false);

    // Inicia partida limpa e toca no botão de mute durante a corrida
    await gamePage.keyboard.press('Space');
    await gamePage.waitForFunction(() => window.state.mode === 'play');
    await gamePage.evaluate(() => {
      window.state.obs = [];
      window.state.next = 99999;
      window.state.eco = 100;
      window.audio.setMuted(false);
    });

    await dispatchCanvasPointer(gamePage, 'pointerdown', layout.centro.x, layout.centro.y, 1);
    await dispatchCanvasPointer(gamePage, 'pointerup', layout.centro.x, layout.centro.y, 1);

    const duranteCorrida = await gamePage.evaluate(() => ({
      muted: window.audio.isMuted(),
      onGround: window.state.rin.onGround,
      duck: window.input.duck,
      eco: window.state.eco,
      paused: window.state.paused
    }));

    expect(duranteCorrida.muted).toBe(true);
    expect(duranteCorrida.onGround).toBe(true);
    expect(duranteCorrida.duck).toBe(false);
    expect(duranteCorrida.eco).toBeGreaterThanOrEqual(99);
    expect(duranteCorrida.paused).toBe(false);
  });

  test('04. Pausa o áudio ao pausar o jogo (P/Esc) e ao ocultar a aba (visibilitychange)', async ({ gamePage }) => {
    await gamePage.keyboard.press('Space');
    await gamePage.waitForFunction(() => window.state.mode === 'play');
    await gamePage.evaluate(() => {
      window.state.obs = [];
      window.state.next = 99999;
    });

    // Pausa com P
    await gamePage.keyboard.press('KeyP');
    const pausadoP = await gamePage.evaluate(() => ({
      gamePaused: window.state.paused,
      audioPaused: window.audio.isPaused(),
      musicPlaying: window.audio.isMusicPlaying()
    }));
    expect(pausadoP.gamePaused).toBe(true);
    expect(pausadoP.audioPaused).toBe(true);
    expect(pausadoP.musicPlaying).toBe(false);

    // Retoma com Espaço (passando por setPause(false))
    await gamePage.keyboard.press('Space');
    const retomado = await gamePage.evaluate(() => ({
      gamePaused: window.state.paused,
      audioPaused: window.audio.isPaused()
    }));
    expect(retomado.gamePaused).toBe(false);
    expect(retomado.audioPaused).toBe(false);

    // Ocultar a aba pausa jogo e áudio
    const oculto = await gamePage.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      document.dispatchEvent(new Event('visibilitychange'));
      return {
        gamePaused: window.state.paused,
        audioPaused: window.audio.isPaused(),
        musicPlaying: window.audio.isMusicPlaying()
      };
    });
    expect(oculto.gamePaused).toBe(true);
    expect(oculto.audioPaused).toBe(true);
    expect(oculto.musicPlaying).toBe(false);
  });

  test('05. Sem erros com AudioContext permanentemente suspenso (autoplay bloqueado) nem sem WebAudio', async ({ page }) => {
    const errors = [];
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(`[console.error] ${msg.text()}`);
    });
    page.on('pageerror', err => {
      errors.push(`[pageerror] ${err.message || String(err)}`);
    });

    // Simula navegador que mantém AudioContext sempre suspenso e rejeita resume()/suspend()
    await page.addInitScript(() => {
      function FakeParam() {
        this.value = 1;
      }
      FakeParam.prototype.setValueAtTime = function () {};
      FakeParam.prototype.linearRampToValueAtTime = function () {};
      FakeParam.prototype.exponentialRampToValueAtTime = function () {};
      FakeParam.prototype.cancelScheduledValues = function () {};

      function FakeNode() {
        this.gain = new FakeParam();
        this.frequency = new FakeParam();
        this.Q = new FakeParam();
      }
      FakeNode.prototype.connect = function () {};
      FakeNode.prototype.start = function () {};
      FakeNode.prototype.stop = function () {};

      function SuspendedAudioContext() {
        this.state = 'suspended';
        this.sampleRate = 44100;
        this.currentTime = 0;
        this.destination = {};
      }
      SuspendedAudioContext.prototype.createGain = function () { return new FakeNode(); };
      SuspendedAudioContext.prototype.createOscillator = function () { return new FakeNode(); };
      SuspendedAudioContext.prototype.createBiquadFilter = function () { return new FakeNode(); };
      SuspendedAudioContext.prototype.createBufferSource = function () { return new FakeNode(); };
      SuspendedAudioContext.prototype.createBuffer = function (_ch, len) {
        return { getChannelData: () => new Float32Array(len) };
      };
      SuspendedAudioContext.prototype.resume = function () {
        return Promise.reject(new Error('Autoplay bloqueado'));
      };
      SuspendedAudioContext.prototype.suspend = function () {
        return Promise.reject(new Error('Falha ao suspender'));
      };

      window.AudioContext = SuspendedAudioContext;
      window.webkitAudioContext = SuspendedAudioContext;
    });

    await page.goto('/', { waitUntil: 'load' });
    await page.waitForFunction(() => Boolean(window.state && window.audio && window.POWERS));

    await page.keyboard.press('Space');
    await page.waitForFunction(() => window.state.mode === 'play');

    // Exercita pulo, todos os poderes, orbe, dano, pausa, mute e game over com AudioContext suspenso
    const res = await page.evaluate(() => {
      window.state.obs = [];
      window.state.next = 99999;

      pressJump();
      for (let i = 0; i < 6; i++) window.update(STEP);

      for (const id of Object.keys(window.POWERS)) {
        window.state.eco = 100;
        window.state.cd.turbina = 0;
        window.state.effects.engasgado = 0;
        window.state.effects.atravessa = 0;
        window.state.effects.escudo = 0;
        window.state.effects.oito_brasas = 0;
        window.state.effects.autoDesvio = 0;
        window.state.effects.revelar = 0;
        window.state.effects.prancha_dagua = 0;
        window.state.lockedHP = false;
        window.state.rin.usedBurst = false;
        if (id === 'estrondo') window.state.rin.onGround = false;
        window.usePower(id);
      }

      // Coleta de orbe
      window.state.orbs = [{ x: window.state.rin.x + 12, y: window.state.rin.y - 25 }];
      for (let i = 0; i < 15; i++) window.update(STEP);

      // Pausa e retoma
      setPause(true);
      setPause(false);

      // Alterna mute
      window.audio.toggleMute();
      window.audio.toggleMute();

      // Dano e game over
      window.state.effects.invencivel = 0;
      window.state.effects.escudo = 0;
      window.state.effects.atravessa = 0;
      window.state.effects.dash = 0;
      window.state.effects.autoDesvio = 0;
      window.state.atravessaUm = 0;
      window.state.rin.inv = 0;
      window.state.rin.y = GROUND;
      window.state.rin.onGround = true;
      window.state.obs = [{ x: window.state.rin.x + 10, y: GROUND - 50, w: 30, h: 50 }];
      for (let i = 0; i < 20; i++) window.update(STEP);

      window.state.hp = 1;
      window.state.lockedHP = true;
      window.state.rin.inv = 0;
      window.state.obs = [{ x: window.state.rin.x + 10, y: GROUND - 50, w: 30, h: 50 }];
      for (let i = 0; i < 20; i++) {
        window.update(STEP);
        if (window.state.mode === 'over') break;
      }
      window.draw();

      return {
        ctxState: window.audio.getContextState(),
        musicPlaying: window.audio.isMusicPlaying(),
        mode: window.state.mode
      };
    });

    // Aguarda um tick para garantir que nenhuma Promise rejeitada sem tratamento apareça
    await page.waitForTimeout(80);

    expect(res.ctxState).toBe('suspended');
    expect(res.musicPlaying).toBe(false);
    expect(res.mode).toBe('over');
    expect(errors).toEqual([]);
  });

  test('05b. Degrada sem erros quando o navegador não possui AudioContext', async ({ page }) => {
    const errors = [];
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(`[console.error] ${msg.text()}`);
    });
    page.on('pageerror', err => {
      errors.push(`[pageerror] ${err.message || String(err)}`);
    });

    await page.addInitScript(() => {
      window.AudioContext = undefined;
      window.webkitAudioContext = undefined;
    });

    await page.goto('/', { waitUntil: 'load' });
    await page.waitForFunction(() => Boolean(window.state && window.audio));

    await page.keyboard.press('Space');
    await page.waitForFunction(() => window.state.mode === 'play');
    await page.keyboard.press('KeyM');
    await page.keyboard.press('KeyM');

    const res = await page.evaluate(() => {
      window.state.eco = 100;
      window.usePower('turbina');
      window.update(STEP);
      window.draw();
      return {
        ctxState: window.audio.getContextState(),
        musicPlaying: window.audio.isMusicPlaying()
      };
    });

    expect(res.ctxState).toBe('unsupported');
    expect(res.musicPlaying).toBe(false);
    expect(errors).toEqual([]);
  });

  test('06. Sintetiza música, stingers e SFX de pulo, orbe e todos os poderes quando AudioContext está ativo', async ({ page }) => {
    const errors = [];
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(`[console.error] ${msg.text()}`);
    });
    page.on('pageerror', err => {
      errors.push(`[pageerror] ${err.message || String(err)}`);
    });

    // Instrumenta um AudioContext ativo para contar osciladores e ruídos gerados sem depender de saída de áudio da VM
    await page.addInitScript(() => {
      window.__audioStats = { oscs: 0, buffers: 0, resumes: 0, suspends: 0 };

      function Param() { this.value = 1; }
      Param.prototype.setValueAtTime = function () {};
      Param.prototype.linearRampToValueAtTime = function () {};
      Param.prototype.exponentialRampToValueAtTime = function () {};
      Param.prototype.cancelScheduledValues = function () {};

      function Node(kind) {
        this.kind = kind;
        this.gain = new Param();
        this.frequency = new Param();
        this.Q = new Param();
      }
      Node.prototype.connect = function () {};
      Node.prototype.start = function () {
        if (this.kind === 'osc') window.__audioStats.oscs++;
        if (this.kind === 'buf') window.__audioStats.buffers++;
      };
      Node.prototype.stop = function () {};

      function ActiveAudioContext() {
        this.state = 'running';
        this.sampleRate = 44100;
        this.currentTime = 0.1;
        this.destination = {};
      }
      ActiveAudioContext.prototype.createGain = function () { return new Node('gain'); };
      ActiveAudioContext.prototype.createOscillator = function () { return new Node('osc'); };
      ActiveAudioContext.prototype.createBiquadFilter = function () { return new Node('filter'); };
      ActiveAudioContext.prototype.createBufferSource = function () { return new Node('buf'); };
      ActiveAudioContext.prototype.createBuffer = function (_ch, len) {
        return { getChannelData: () => new Float32Array(len) };
      };
      ActiveAudioContext.prototype.resume = function () {
        this.state = 'running';
        window.__audioStats.resumes++;
        return Promise.resolve();
      };
      ActiveAudioContext.prototype.suspend = function () {
        this.state = 'suspended';
        window.__audioStats.suspends++;
        return Promise.resolve();
      };

      window.AudioContext = ActiveAudioContext;
      window.webkitAudioContext = ActiveAudioContext;
    });

    await page.goto('/', { waitUntil: 'load' });
    await page.waitForFunction(() => Boolean(window.state && window.audio && window.POWERS));

    // Inicia partida -> dispara stinger de início e música
    await page.keyboard.press('Space');
    await page.waitForFunction(() => window.state.mode === 'play');

    const aposInicio = await page.evaluate(() => ({
      musicPlaying: window.audio.isMusicPlaying(),
      oscs: window.__audioStats.oscs,
      buffers: window.__audioStats.buffers
    }));
    expect(aposInicio.musicPlaying).toBe(true);
    expect(aposInicio.oscs).toBeGreaterThan(0);

    // Aguarda passar o intervalo de throttle (35 ms) do stinger de início
    await page.waitForTimeout(50);

    // Testa todos os SFX e stingers diretamente (pulo, orbe, cada poder, dano, game over)
    const eventos = await page.evaluate(() => {
      const results = {};
      for (const sfx of window.audio.SFX_NAMES) {
        const antes = window.__audioStats.oscs + window.__audioStats.buffers;
        const ok = window.audio.playSfx(sfx);
        const depois = window.__audioStats.oscs + window.__audioStats.buffers;
        results['sfx:' + sfx] = ok && depois > antes;
      }
      for (const st of window.audio.STINGER_NAMES) {
        const antes = window.__audioStats.oscs + window.__audioStats.buffers;
        const ok = window.audio.playStinger(st);
        const depois = window.__audioStats.oscs + window.__audioStats.buffers;
        results['stinger:' + st] = ok && depois > antes;
      }
      return results;
    });

    for (const [k, disparou] of Object.entries(eventos)) {
      expect(disparou, `${k} deve sintetizar som quando ativo`).toBe(true);
    }

    // Pausa suspende o contexto e para a música; game over também para a música
    await page.keyboard.press('KeyP');
    const pausou = await page.evaluate(() => ({
      musicPlaying: window.audio.isMusicPlaying(),
      suspends: window.__audioStats.suspends
    }));
    expect(pausou.musicPlaying).toBe(false);
    expect(pausou.suspends).toBeGreaterThan(0);

    await page.keyboard.press('KeyP');
    const retomou = await page.evaluate(() => ({
      musicPlaying: window.audio.isMusicPlaying(),
      resumes: window.__audioStats.resumes
    }));
    expect(retomou.musicPlaying).toBe(true);
    expect(retomou.resumes).toBeGreaterThan(0);

    // Game over interrompe música de fundo
    const over = await page.evaluate(() => {
      window.state.obs = [];
      window.state.next = 99999;
      window.state.hp = 1;
      window.state.lockedHP = true;
      window.state.rin.inv = 0;
      window.state.obs = [{ x: window.state.rin.x + 10, y: GROUND - 50, w: 30, h: 50 }];
      for (let i = 0; i < 20; i++) {
        window.update(STEP);
        if (window.state.mode === 'over') break;
      }
      return {
        mode: window.state.mode,
        musicPlaying: window.audio.isMusicPlaying()
      };
    });
    expect(over.mode).toBe('over');
    expect(over.musicPlaying).toBe(false);
    expect(errors).toEqual([]);
  });

  test('07. Service worker (sw.js) inclui ./js/audio.js e versão de cache atualizada', async ({ gamePage }) => {
    const swText = await gamePage.evaluate(() => fetch('sw.js').then(r => r.text()));
    expect(swText).toContain("'./js/audio.js'");
    const match = swText.match(/const C = 'rin-v(\d+)';/);
    expect(match).not.toBeNull();
    expect(Number(match[1])).toBeGreaterThanOrEqual(8);
  });
});
