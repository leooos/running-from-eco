'use strict';

const { test, expect } = require('./fixtures');

test.describe('Colossos da Maré Sombria — aparição, telegrafia, vulnerabilidades, recompensas e game over', () => {
  test('01. Colosso aparece ao atingir a pontuação alvo, pausa spawn comum, entra sem teleporte e telegrafa ataques na HUD', async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.state.eco = 100;
      window.state.score = BAL.colossoDistIni - 2;
      window.state.obs = [];
      window.state.next = 99999;

      // Avança até disparar o encontro naturalmente por distância/pontuação
      let entrouEmAviso = false;
      for (let i = 0; i < 60; i++) {
        window.update(STEP);
        if (window.state.colosso && window.state.colosso.fase === 'aviso') {
          entrouEmAviso = true;
          break;
        }
      }
      window.draw();

      const colossoIni = window.state.colosso ? {
        id: window.state.colosso.id,
        nome: window.state.colosso.nome,
        poder: window.state.colosso.poder,
        fase: window.state.colosso.fase,
        xIni: window.state.colosso.x
      } : null;

      // Simula fase de aviso + entrada + luta medindo deslocamento por passo (sem teleporte)
      let viuEntrada = false;
      let viuLuta = false;
      let viuTelegrafia = false;
      let textoTelegrafia = '';
      let viuAtaqueColosso = false;
      let maxSaltoX = 0;
      let spawnComumDuranteColosso = false;
      window.state.next = 1; // se não pausasse spawn comum, spawnaria imediatamente

      let xAnterior = window.state.colosso ? window.state.colosso.x : 0;
      for (let i = 0; i < 720; i++) {
        // Mantém invulnerável para não encerrar o teste durante a observação da telegrafia
        window.state.rin.inv = 1;
        window.update(STEP);
        const c = window.state.colosso;
        if (!c) break;

        if (c.fase === 'entrada') viuEntrada = true;
        if (c.fase === 'luta') viuLuta = true;
        if (c.fase === 'entrada' || c.fase === 'luta') {
          const dx = Math.abs(c.x - xAnterior);
          if (dx > maxSaltoX) maxSaltoX = dx;
        }
        xAnterior = c.x;

        if (c.fase === 'luta' && c.atkEstado === 'telegrafia') {
          viuTelegrafia = true;
          textoTelegrafia = c.avisoAtaque;
          window.draw();
        }
        if (window.state.obs.some(o => o.colosso)) {
          viuAtaqueColosso = true;
        }
        if (window.state.obs.some(o => !o.colosso)) {
          spawnComumDuranteColosso = true;
        }
        if (viuTelegrafia && viuAtaqueColosso) break;
      }

      window.draw();

      return {
        totalDefinidos: COLOSSOS.length,
        ids: COLOSSOS.map(d => d.id),
        entrouEmAviso,
        colossoIni,
        viuEntrada,
        viuLuta,
        viuTelegrafia,
        textoTelegrafia,
        viuAtaqueColosso,
        spawnComumDuranteColosso,
        maxSaltoX,
        passoEntradaMax: BAL.colossoEntradaVel * STEP
      };
    });

    expect(res.totalDefinidos).toBe(3);
    expect(res.ids).toEqual(['emparedado', 'arrastao', 'rasga_chao']);
    expect(res.entrouEmAviso).toBe(true);
    expect(res.colossoIni).toMatchObject({
      id: 'emparedado',
      nome: 'O Emparedado',
      poder: 'estrondo',
      fase: 'aviso'
    });
    expect(res.viuEntrada).toBe(true);
    expect(res.viuLuta).toBe(true);
    expect(res.viuTelegrafia).toBe(true);
    expect(res.textoTelegrafia.length).toBeGreaterThan(5);
    expect(res.viuAtaqueColosso).toBe(true);
    expect(res.spawnComumDuranteColosso).toBe(false);
    expect(res.maxSaltoX).toBeLessThanOrEqual(res.passoEntradaMax + 0.5);
  });

  test('02. O Emparedado (emparedado): Estrondo fere e derrota com recompensa; outros poderes são ignorados', async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.state.next = 99999;
      window.spawnColosso('emparedado', true);

      // Avança até fase de luta
      for (let i = 0; i < 160 && window.state.colosso.fase !== 'luta'; i++) {
        window.update(STEP);
      }
      const faseLuta = window.state.colosso.fase;
      const hpInicial = window.state.colosso.hp;

      // Testa todos os poderes errados — nenhum pode ferir O Emparedado
      const poderesErrados = ['turbina', 'prancha_dagua', 'cupula_instante', 'oito_brasas', 'passo_relampago', 'vigilia_ferro'];
      const hpAposErrados = {};
      for (const pid of poderesErrados) {
        window.state.eco = 100;
        window.state.cd.turbina = 0;
        window.state.effects.engasgado = 0;
        window.state.effects.escudo = 0;
        window.state.effects.oito_brasas = 0;
        window.state.effects.autoDesvio = 0;
        window.state.effects.revelar = 0;
        window.state.effects.prancha_dagua = 0;
        window.state.effects.atravessa = 0;
        window.state.lockedHP = false;
        window.usePower(pid);
        hpAposErrados[pid] = window.state.colosso.hp;
      }
      const avisoErro = window.state.colosso.avisoErro ? window.state.colosso.avisoErro.txt : '';
      const tentativasErradas = window.state.colosso.tentativasErradas;
      window.draw();

      // Usa o poder certo: Estrondo (no ar)
      const scoreAntesDerrota = window.state.score;
      const ecoAntesGolpe1 = 100;
      window.state.eco = ecoAntesGolpe1;
      pressJump();
      for (let i = 0; i < 10; i++) window.update(STEP);
      const golpe1 = window.usePower('estrondo');
      const hpAposGolpe1 = window.state.colosso.hp;

      // Aterrissa e espera passar a breve invul de hit do colosso
      for (let i = 0; i < 150; i++) {
        window.state.rin.inv = 1;
        window.update(STEP);
        if (window.state.rin.onGround && window.state.colosso.invulHit <= 0) break;
      }

      // Segundo golpe certo derrota O Emparedado
      window.state.eco = 50; // suficiente para Estrondo (35) e deixa espaço para validar bônus de Eco (+40)
      pressJump();
      for (let i = 0; i < 10; i++) window.update(STEP);
      const golpe2 = window.usePower('estrondo');
      const faseDerrota = window.state.colosso.fase;
      const hpFinalColosso = window.state.colosso.hp;
      const scoreAposDerrota = window.state.score;
      const ecoAposDerrota = window.state.eco;
      const orbesRecompensa = window.state.orbs.length;
      const derrotados = window.state.colossosDerrotados;
      const bannerTitulo = window.state.bannerColosso ? window.state.bannerColosso.titulo : '';
      const bannerSub = window.state.bannerColosso ? window.state.bannerColosso.subtitulo : '';
      const proxIdx = window.state.colossoIdx;
      window.draw();

      // Avança até terminar animação de derrota e voltar à corrida normal
      for (let i = 0; i < 200; i++) {
        window.state.rin.inv = 1;
        window.update(STEP);
      }
      const colossoLimpo = window.state.colosso === null;

      return {
        faseLuta,
        hpInicial,
        hpAposErrados,
        avisoErro,
        tentativasErradas,
        golpe1,
        hpAposGolpe1,
        golpe2,
        faseDerrota,
        hpFinalColosso,
        ganhoScore: scoreAposDerrota - scoreAntesDerrota,
        ecoAposDerrota,
        orbesRecompensa,
        derrotados,
        bannerTitulo,
        bannerSub,
        proxIdx,
        colossoLimpo
      };
    });

    expect(res.faseLuta).toBe('luta');
    expect(res.hpInicial).toBe(2);
    for (const [pid, hp] of Object.entries(res.hpAposErrados)) {
      expect(hp, `poder errado ${pid} não deve ferir O Emparedado`).toBe(2);
    }
    expect(res.tentativasErradas).toBe(6);
    expect(res.avisoErro).toContain('ESTRONDO');
    expect(res.golpe1).toBe(true);
    expect(res.hpAposGolpe1).toBe(1);
    expect(res.golpe2).toBe(true);
    expect(res.faseDerrota).toBe('derrota');
    expect(res.hpFinalColosso).toBe(0);
    expect(res.ganhoScore).toBeGreaterThanOrEqual(300);
    expect(res.ecoAposDerrota).toBeGreaterThanOrEqual(50);
    expect(res.orbesRecompensa).toBeGreaterThanOrEqual(3);
    expect(res.derrotados).toBe(1);
    expect(res.bannerTitulo).toContain('O dom voltou para casa');
    expect(res.bannerSub).toContain('terceira muralha');
    expect(res.proxIdx).toBe(1);
    expect(res.colossoLimpo).toBe(true);
  });

  test('03. Arrastão (arrastao): Turbina e Turbina forte ferem e derrotam; outros poderes são ignorados', async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.state.next = 99999;
      window.spawnColosso('arrastao', true);

      for (let i = 0; i < 160 && window.state.colosso.fase !== 'luta'; i++) {
        window.update(STEP);
      }

      // Poderes errados (incluindo Estrondo e Prancha d'Água) não reduzem vida do Arrastão
      window.state.eco = 100;
      pressJump();
      for (let i = 0; i < 8; i++) window.update(STEP);
      window.usePower('estrondo');
      const hpAposEstrondo = window.state.colosso.hp;

      for (let i = 0; i < 120; i++) {
        window.state.rin.inv = 1;
        window.update(STEP);
        if (window.state.rin.onGround) break;
      }

      window.state.eco = 100;
      window.usePower('prancha_dagua');
      const hpAposPrancha = window.state.colosso.hp;

      window.state.eco = 100;
      window.usePower('cupula_instante');
      const hpAposCupula = window.state.colosso.hp;
      const avisoErro = window.state.colosso.avisoErro ? window.state.colosso.avisoErro.txt : '';

      // Observa ataques do Arrastão (pata rasteira e pata alta) — considerando que Cúpula do Instante acabou de desacelerar o tempo
      let viuPataBaixa = false;
      let viuPataAlta = false;
      for (let i = 0; i < 1200; i++) {
        window.state.rin.inv = 1;
        window.update(STEP);
        for (const o of window.state.obs) {
          if (o.tipo === 'colosso_pata') {
            if (o.fly) viuPataAlta = true;
            else viuPataBaixa = true;
          }
        }
        if (viuPataBaixa && viuPataAlta) break;
      }
      window.draw();

      // 1º golpe certo: Turbina rápida
      window.state.eco = 100;
      window.state.cd.turbina = 0;
      window.state.effects.atravessa = 0;
      const golpe1 = window.usePower('turbina');
      const hpAposGolpe1 = window.state.colosso.hp;

      // Aguarda cooldown da Turbina (1,2 s)
      for (let i = 0; i < 160; i++) {
        window.state.rin.inv = 1;
        window.update(STEP);
      }

      // 2º golpe certo: Turbina forte também derrota o Arrastão
      window.state.eco = 100;
      const golpe2 = window.usePower('turbina_forte');
      const faseDerrota = window.state.colosso.fase;
      const hpFinal = window.state.colosso.hp;
      const bannerSub = window.state.bannerColosso ? window.state.bannerColosso.subtitulo : '';
      window.draw();

      return {
        hpAposEstrondo,
        hpAposPrancha,
        hpAposCupula,
        avisoErro,
        viuPataBaixa,
        viuPataAlta,
        golpe1,
        hpAposGolpe1,
        golpe2,
        faseDerrota,
        hpFinal,
        bannerSub
      };
    });

    expect(res.hpAposEstrondo).toBe(2);
    expect(res.hpAposPrancha).toBe(2);
    expect(res.hpAposCupula).toBe(2);
    expect(res.avisoErro).toContain('TURBINA');
    expect(res.viuPataBaixa).toBe(true);
    expect(res.viuPataAlta).toBe(true);
    expect(res.golpe1).toBe(true);
    expect(res.hpAposGolpe1).toBe(1);
    expect(res.golpe2).toBe(true);
    expect(res.faseDerrota).toBe('derrota');
    expect(res.hpFinal).toBe(0);
    expect(res.bannerSub).toContain('alguém espera');
  });

  test("04. Rasga-Chão (rasga_chao): Prancha d'Água fere e derrota; outros poderes são ignorados; ataques abrem fenda/espinhos", async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.state.next = 99999;
      window.spawnColosso('rasga_chao', true);

      for (let i = 0; i < 160 && window.state.colosso.fase !== 'luta'; i++) {
        window.update(STEP);
      }

      // Poderes errados não ferem o Rasga-Chão
      window.state.eco = 100;
      window.usePower('turbina');
      const hpAposTurbina = window.state.colosso.hp;

      window.state.eco = 100;
      window.usePower('vigilia_ferro');
      const hpAposVigilia = window.state.colosso.hp;
      const avisoErro = window.state.colosso.avisoErro ? window.state.colosso.avisoErro.txt : '';

      // Observa ataque de fenda/espinhos do Rasga-Chão
      let viuFendaOuEspinhos = false;
      for (let i = 0; i < 420; i++) {
        window.state.rin.inv = 1;
        window.update(STEP);
        if (window.state.obs.some(o => o.colosso && (o.tipo === 'buraco' || o.tipo === 'espinhos'))) {
          viuFendaOuEspinhos = true;
          break;
        }
      }
      window.draw();

      // 1º golpe certo: Prancha d'Água
      window.state.eco = 100;
      const golpe1 = window.usePower('prancha_dagua');
      const hpAposGolpe1 = window.state.colosso.hp;

      // Avança até expirar Prancha d'Água (3,5 s) para usar novamente
      for (let i = 0; i < 440; i++) {
        window.state.rin.inv = 1;
        window.update(STEP);
      }

      // 2º golpe certo derrota Rasga-Chão
      window.state.eco = 100;
      const golpe2 = window.usePower('prancha_dagua');
      const faseDerrota = window.state.colosso.fase;
      const hpFinal = window.state.colosso.hp;
      const bannerSub = window.state.bannerColosso ? window.state.bannerColosso.subtitulo : '';
      const proxIdx = window.state.colossoIdx;
      window.draw();

      return {
        hpAposTurbina,
        hpAposVigilia,
        avisoErro,
        viuFendaOuEspinhos,
        golpe1,
        hpAposGolpe1,
        golpe2,
        faseDerrota,
        hpFinal,
        bannerSub,
        proxIdx
      };
    });

    expect(res.hpAposTurbina).toBe(2);
    expect(res.hpAposVigilia).toBe(2);
    expect(res.avisoErro).toContain("PRANCHA D'ÁGUA");
    expect(res.viuFendaOuEspinhos).toBe(true);
    expect(res.golpe1).toBe(true);
    expect(res.hpAposGolpe1).toBe(1);
    expect(res.golpe2).toBe(true);
    expect(res.faseDerrota).toBe('derrota');
    expect(res.hpFinal).toBe(0);
    expect(res.bannerSub).toContain('esquecemos de cantar');
    expect(res.proxIdx).toBe(0);
  });

  test('05. Ataques do colosso causam dano e levam a game over (normal e com vida travada em 1%), sem erros no console', async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      // Caso A: partida sem desviar durante O Emparedado -> leva dano dos blocos até game over
      window.reset();
      window.state.next = 99999;
      window.spawnColosso('emparedado', true);

      let levouDano = false;
      for (let i = 0; i < 2400 && window.state.mode === 'play'; i++) {
        window.update(STEP);
        if (window.state.hp < HP_MAX) levouDano = true;
        if (i % 120 === 0) window.draw();
      }
      window.draw();

      const casoNormal = {
        levouDano,
        mode: window.state.mode,
        hp: window.state.hp
      };

      // Caso B: com vida travada em 1%, um único ataque do colosso é fatal
      window.reset();
      window.state.next = 99999;
      window.state.lockedHP = true;
      window.state.hp = 1;
      window.spawnColosso('rasga_chao', true);

      for (let i = 0; i < 1200 && window.state.mode === 'play'; i++) {
        window.update(STEP);
      }
      window.draw();

      return {
        casoNormal,
        casoLocked: {
          mode: window.state.mode,
          hp: window.state.hp
        }
      };
    });

    expect(res.casoNormal.levouDano).toBe(true);
    expect(res.casoNormal.mode).toBe('over');
    expect(res.casoNormal.hp).toBe(0);
    expect(res.casoLocked.mode).toBe('over');
    expect(res.casoLocked.hp).toBe(0);
  });

  test('06. Preserva física (STEP, GRAV, JUMP_V), layout dos 7 botões em L e retoma spawn comum após derrota', async ({ gamePage }) => {
    const res = await gamePage.evaluate(() => {
      window.reset();
      window.spawnColosso('emparedado', true);

      for (let i = 0; i < 160 && window.state.colosso.fase !== 'luta'; i++) {
        window.update(STEP);
      }

      // Derrota rápida com 2 golpes de Estrondo
      for (let g = 0; g < 2; g++) {
        window.state.eco = 100;
        pressJump();
        for (let i = 0; i < 8; i++) window.update(STEP);
        window.usePower('estrondo');
        for (let i = 0; i < 150; i++) {
          window.state.rin.inv = 1;
          window.update(STEP);
          if (window.state.rin.onGround && (!window.state.colosso || window.state.colosso.invulHit <= 0)) break;
        }
      }

      // Aguarda encerrar animação de derrota e confirma retorno do spawn normal
      let voltouSpawnComum = false;
      for (let i = 0; i < 360; i++) {
        window.state.rin.inv = 1;
        window.update(STEP);
        if (!window.state.colosso && window.state.obs.some(o => !o.colosso)) {
          voltouSpawnComum = true;
          break;
        }
      }

      return {
        voltouSpawnComum,
        step: STEP,
        grav: GRAV,
        jumpV: JUMP_V,
        br: BR,
        btns: BTNS.map(b => ({ id: b.id, x: b.x, y: b.y }))
      };
    });

    expect(res.voltouSpawnComum).toBe(true);
    expect(res.step).toBe(1 / 120);
    expect(res.grav).toBe(2600);
    expect(res.jumpV).toBe(-820);
    expect(res.br).toBe(42);
    expect(res.btns).toEqual([
      { id: 'turbina', x: 960 - 52, y: 400 - 52 },
      { id: 'estrondo', x: 960 - 52, y: 400 - 142 },
      { id: 'cupula_instante', x: 960 - 52, y: 400 - 232 },
      { id: 'oito_brasas', x: 960 - 142, y: 400 - 50 },
      { id: 'passo_relampago', x: 960 - 232, y: 400 - 50 },
      { id: 'vigilia_ferro', x: 960 - 322, y: 400 - 50 },
      { id: 'prancha_dagua', x: 960 - 412, y: 400 - 50 }
    ]);
  });
});
