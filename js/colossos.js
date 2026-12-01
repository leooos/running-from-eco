'use strict';

// ===== COLOSSOS DA MARÉ SOMBRIA =====
// Definições alinhadas a data/colossos.json e data/textos.json (nomes, poderes e falas aprovados).
var COLOSSOS = [
  {
    id: 'emparedado',
    ordem: 1,
    nome: 'O Emparedado',
    poder: 'estrondo',
    poderNome: 'Estrondo',
    poderDica: 'USE ESTRONDO (pule no ar / X)',
    poderAceitos: ['estrondo'],
    corCorpo: '#564758',
    corDetalhe: '#88748a',
    corAura: '#e8742a',
    corFeixe: '255,165,60',
    w: 118,
    h: 146,
    alvoX: W - 185,
    falas: {
      entrada: 'Ninguém passa. Ninguém nunca passou.',
      golpe: 'Pedra sobre pedra...',
      derrota: 'Os blocos... estão voltando para casa.'
    },
    linhaDaCarta: 'Se você lê isto, a Maré já passou da terceira muralha.'
  },
  {
    id: 'arrastao',
    ordem: 2,
    nome: 'Arrastão',
    poder: 'turbina',
    poderNome: 'Turbina',
    poderDica: 'USE TURBINA (C / Z)',
    poderAceitos: ['turbina', 'turbina_forte'],
    corCorpo: '#33465a',
    corDetalhe: '#5e7e99',
    corAura: '#d4a017',
    corFeixe: '255,210,80',
    w: 146,
    h: 92,
    alvoX: W - 210,
    falas: {
      entrada: 'Também levo uma carta. Esqueci para quem.',
      golpe: 'Mais rápido, mais rápido!',
      derrota: 'Ah... era para minha irmã.'
    },
    linhaDaCarta: 'Não corra de medo. Corra porque alguém espera do outro lado.'
  },
  {
    id: 'rasga_chao',
    ordem: 3,
    nome: 'Rasga-Chão',
    poder: 'prancha_dagua',
    poderNome: "Prancha d'Água",
    poderDica: "USE PRANCHA D'ÁGUA (D / N)",
    poderAceitos: ['prancha_dagua'],
    corCorpo: '#4d372f',
    corDetalhe: '#85604d',
    corAura: '#148fa0',
    corFeixe: '90,210,255',
    w: 132,
    h: 112,
    alvoX: W - 195,
    falas: {
      entrada: 'Tenho sede. Faz tanto tempo.',
      golpe: 'O chão também tem sede.',
      derrota: 'Água... eu lembro de você.'
    },
    linhaDaCarta: 'A Maré não nasceu do mal. Nasceu do que esquecemos de cantar.'
  }
];

function buscarDefColosso(idOuIndice) {
  if (typeof idOuIndice === 'number') {
    const idx = ((idOuIndice % COLOSSOS.length) + COLOSSOS.length) % COLOSSOS.length;
    return COLOSSOS[idx];
  }
  if (typeof idOuIndice === 'string') {
    return COLOSSOS.find(d => d.id === idOuIndice) || COLOSSOS[0];
  }
  return COLOSSOS[0];
}

function criarEncontroColosso(def, pularAviso) {
  return {
    id: def.id,
    ordem: def.ordem,
    nome: def.nome,
    poder: def.poder,
    poderNome: def.poderNome,
    def,
    fase: pularAviso ? 'entrada' : 'aviso',
    faseT: pularAviso ? 0 : BAL.colossoAvisoDur,
    tempo: 0,
    lutaT: 0,
    x: W + 140,
    baseX: def.alvoX,
    y: GROUND - def.h,
    w: def.w,
    h: def.h,
    hp: BAL.colossoHp,
    hpMax: BAL.colossoHp,
    invulHit: 0,
    hitFlash: 0,
    resistFlash: 0,
    janelaRosa: 0,
    atkEstado: 'espera',
    atkTimer: BAL.colossoIntervaloAtk * 0.75,
    atkCount: 0,
    proxAtaqueTipo: 'padrao',
    avisoAtaque: '',
    orbTimer: BAL.colossoOrbIntervalo * 0.6,
    fala: def.falas.entrada,
    falaT: 3.2,
    avisoErro: null,
    golpesCertos: 0,
    tentativasErradas: 0,
    ultimoPoderCerto: null,
    ultimoPoderErrado: null
  };
}

function spawnColosso(idOuIndice, pularAviso) {
  const s = state;
  if (!s) return null;
  const def = idOuIndice === undefined ? buscarDefColosso(s.colossoIdx || 0) : buscarDefColosso(idOuIndice);
  s.colosso = criarEncontroColosso(def, Boolean(pularAviso));
  return s.colosso;
}

function pontoFracoColosso(c) {
  if (c.id === 'emparedado') {
    return { x: c.x + 26, y: c.y + c.h * 0.48, r: c.janelaRosa > 0 ? 15 : 12 };
  }
  if (c.id === 'arrastao') {
    return { x: c.x + 14, y: c.y + 26, r: 13 };
  }
  return { x: c.x + c.w * 0.42, y: c.y + c.h * 0.52, r: 14 };
}

function textoTelegrafiaAtaque(c) {
  if (c.id === 'emparedado') return 'BLOCO ROLANDO — PULE!';
  if (c.id === 'arrastao') {
    return c.proxAtaqueTipo === 'alto' ? 'PATA ALTA — ABAIXE!' : 'PATA RASTEIRA — PULE!';
  }
  return c.proxAtaqueTipo === 'espinhos' ? 'ESPINHOS SECOS — PULE OU PRANCHA!' : 'FENDA NO CHÃO — PULE OU PRANCHA!';
}

function executarAtaqueColosso(s, c) {
  const origemX = Math.max(W - 220, c.x - 12);
  c.atkCount++;
  c.fala = c.def.falas.golpe;
  c.falaT = 1.9;

  if (c.id === 'emparedado') {
    // Bate o escudo no chão e lança bloco rolando; fresta do escudo expõe ainda mais o ponto rosa
    s.obs.push({
      x: origemX,
      y: GROUND - 42,
      w: 40,
      h: 42,
      tipo: 'colosso_bloco',
      colosso: true,
      dano: BAL.colossoDano
    });
    c.janelaRosa = BAL.colossoJanelaRosa;
    burst(s, origemX + 12, GROUND - 8, '180,150,170', 10);
  } else if (c.id === 'arrastao') {
    const alto = c.proxAtaqueTipo === 'alto';
    s.obs.push({
      x: origemX,
      y: alto ? GROUND - 76 : GROUND - 36,
      w: alto ? 50 : 48,
      h: 36,
      fly: alto,
      tipo: 'colosso_pata',
      colosso: true,
      dano: BAL.colossoDano
    });
    burst(s, origemX + 16, alto ? GROUND - 58 : GROUND - 16, '110,160,210', 8);
  } else {
    if (c.proxAtaqueTipo === 'espinhos') {
      s.obs.push({
        x: origemX,
        y: GROUND - 22,
        w: 68,
        h: 22,
        tipo: 'espinhos',
        colosso: true,
        dano: BAL.colossoDano
      });
    } else {
      s.obs.push({
        x: origemX,
        y: GROUND - 8,
        w: 76,
        h: H - GROUND + 8,
        tipo: 'buraco',
        colosso: true,
        dano: BAL.colossoDano
      });
    }
    burst(s, origemX + 24, GROUND - 4, '160,110,85', 10);
  }
}

function derrotarColosso(s, c) {
  c.fase = 'derrota';
  c.faseT = 1.4;
  c.atkEstado = 'espera';
  c.avisoAtaque = '';
  c.avisoErro = null;
  c.fala = c.def.falas.derrota;
  c.falaT = 2.4;

  const pf = pontoFracoColosso(c);
  burst(s, pf.x, pf.y, '255,95,165', 22);
  burst(s, c.x + c.w / 2, c.y + c.h / 2, c.def.corFeixe, 18);

  // Limpa ataques ativos do colosso para um retorno justo à corrida
  for (const o of s.obs) {
    if (o.colosso) o.dead = true;
  }

  // Recompensas: pontos, Eco e orbes na pista
  s.score += BAL.colossoRecompensaPontos;
  addEco(s, BAL.colossoRecompensaEco);
  for (let i = 0; i < BAL.colossoRecompensaOrbes; i++) {
    s.orbs.push({ x: W - 120 + i * 75, y: GROUND - 58 - (i % 2) * 32 });
  }

  s.colossosDerrotados = (s.colossosDerrotados || 0) + 1;
  s.colossoIdx = (c.ordem) % COLOSSOS.length;
  s.proximoColossoScore = s.score + BAL.colossoDistPasso;
  s.bannerColosso = {
    titulo: 'O dom voltou para casa  +' + BAL.colossoRecompensaPontos + ' pts  +' + BAL.colossoRecompensaEco + ' Eco',
    subtitulo: 'Carta: "' + c.def.linhaDaCarta + '"',
    cor: '#ff8ec4',
    t: 0,
    life: 4.2
  };
  texto(s, pf.x - 40, pf.y - 26, 'COLOSSO DERROTADO!', '255,130,195');
  if (typeof audio !== 'undefined') audio.playStinger('destrave');
}

function onPowerUsedColosso(s, id) {
  const c = s.colosso;
  if (!c || (c.fase !== 'luta' && !(c.fase === 'entrada' && c.x < W - 20))) return false;

  const pf = pontoFracoColosso(c);
  const r = s.rin;
  const rx = r.x + r.dashOff + r.w;
  const ry = r.y - r.h / 2;

  if (c.def.poderAceitos.includes(id)) {
    if (c.invulHit > 0) return false;
    c.hp = Math.max(0, c.hp - 1);
    c.invulHit = BAL.colossoInvulHit;
    c.hitFlash = 0.42;
    c.golpesCertos++;
    c.ultimoPoderCerto = id;
    c.avisoErro = null;

    s.fx.push({
      type: 'feixe_colosso',
      x1: rx, y1: ry, x2: pf.x, y2: pf.y,
      cor: c.def.corFeixe, t: 0, life: 0.35
    });
    burst(s, pf.x, pf.y, '255,95,165', 16);

    if (c.hp <= 0) {
      derrotarColosso(s, c);
    } else {
      c.janelaRosa = BAL.colossoJanelaRosa;
      texto(s, pf.x - 36, pf.y - 22, 'PONTO FRACO! ' + c.hp + '/' + c.hpMax, '255,140,200');
    }
    return true;
  }

  // Poder errado: não causa dano ao colosso e orienta o jogador na HUD
  c.resistFlash = 0.45;
  c.tentativasErradas++;
  c.ultimoPoderErrado = id;
  c.avisoErro = { txt: 'SEM EFEITO! ' + c.def.poderDica, t: 1.8 };
  burst(s, c.x + 12, c.y + c.h * 0.5, '175,155,195', 8);
  texto(s, c.x, c.y - 12, 'RESISTIU!', '210,190,230');
  return false;
}

function danoColossoDireto(s, c) {
  const r = s.rin;
  burst(s, r.x + r.dashOff + r.w / 2, r.y - r.h / 2, '200,80,255', 12);
  if (s.lockedHP) s.hp = 0;
  else s.hp -= BAL.colossoDano;
  if (s.hp <= 0) { gameOver(s); return; }
  r.inv = BAL.invulDano;
  r.hurtT = 0;
  texto(s, r.x, r.y - r.h - 20, '-' + BAL.colossoDano, '255,90,90');
  if (typeof audio !== 'undefined') audio.playStinger('dano');
}

function updateColosso(s, dt) {
  if (s.bannerColosso) {
    s.bannerColosso.t += dt;
    if (s.bannerColosso.t >= s.bannerColosso.life) s.bannerColosso = null;
  }

  // Dispara novo encontro ao atingir a pontuação alvo
  if (!s.colosso) {
    if (s.score >= s.proximoColossoScore) {
      spawnColosso(s.colossoIdx, false);
    }
    return;
  }

  const c = s.colosso;
  c.tempo += dt;
  if (c.invulHit > 0) c.invulHit = Math.max(0, c.invulHit - dt);
  if (c.hitFlash > 0) c.hitFlash = Math.max(0, c.hitFlash - dt);
  if (c.resistFlash > 0) c.resistFlash = Math.max(0, c.resistFlash - dt);
  if (c.janelaRosa > 0) c.janelaRosa = Math.max(0, c.janelaRosa - dt);
  if (c.falaT > 0) c.falaT = Math.max(0, c.falaT - dt);
  if (c.avisoErro) {
    c.avisoErro.t -= dt;
    if (c.avisoErro.t <= 0) c.avisoErro = null;
  }

  if (c.fase === 'aviso') {
    c.faseT -= dt;
    if (c.faseT <= 0) {
      c.fase = 'entrada';
      c.fala = c.def.falas.entrada;
      c.falaT = 3.2;
    }
    return;
  }

  if (c.fase === 'entrada') {
    const passo = BAL.colossoEntradaVel * dt;
    c.x = Math.max(c.baseX, c.x - passo);
    c.y = GROUND - c.h;
    if (c.x <= c.baseX + 0.5) {
      c.x = c.baseX;
      c.fase = 'luta';
      c.lutaT = 0;
    }
    return;
  }

  if (c.fase === 'derrota') {
    c.faseT -= dt;
    c.x += BAL.colossoSaidaVel * 0.55 * dt;
    if (Math.random() < dt * 20) {
      burst(s, c.x + Math.random() * c.w, c.y + Math.random() * c.h, '255,110,175', 2);
    }
    if (c.faseT <= 0) {
      s.colosso = null;
      s.next = Math.max(s.next, 240);
    }
    return;
  }

  if (c.fase === 'recuo') {
    c.x += BAL.colossoSaidaVel * dt;
    if (c.x > W + 180) {
      s.colossoIdx = (c.ordem) % COLOSSOS.length;
      s.colosso = null;
      s.proximoColossoScore = s.score + BAL.colossoDistPasso;
      s.next = Math.max(s.next, 240);
    }
    return;
  }

  // Fase 'luta': movimento contínuo suave sem teleporte
  c.lutaT += dt;
  const fatorTempo = Math.min(1, worldMult(s));
  const ampX = c.id === 'arrastao' ? 22 : 12;
  const freqX = c.id === 'arrastao' ? 2.6 : 1.5;
  c.x = c.baseX + Math.sin(c.lutaT * freqX) * ampX;
  c.y = GROUND - c.h + (c.id === 'rasga_chao' ? 0 : Math.sin(c.lutaT * 3.2) * 3);

  // Orbes periódicos durante o encontro para garantir Eco para o poder certo
  c.orbTimer -= dt;
  if (c.orbTimer <= 0) {
    c.orbTimer = BAL.colossoOrbIntervalo;
    s.orbs.push({ x: Math.max(W - 80, c.x - 10), y: GROUND - 52 - Math.random() * 48 });
  }

  // Ciclo de ataque com telegrafia clara
  c.atkTimer -= dt * fatorTempo;
  if (c.atkEstado === 'espera' && c.atkTimer <= 0) {
    c.atkEstado = 'telegrafia';
    c.atkTimer = BAL.colossoTelegrafia;
    if (c.id === 'arrastao') {
      c.proxAtaqueTipo = (c.atkCount % 2 === 1) ? 'alto' : 'baixo';
    } else if (c.id === 'rasga_chao') {
      c.proxAtaqueTipo = (c.atkCount % 2 === 1) ? 'espinhos' : 'fenda';
    } else {
      c.proxAtaqueTipo = 'bloco';
    }
    c.avisoAtaque = textoTelegrafiaAtaque(c);
  } else if (c.atkEstado === 'telegrafia' && c.atkTimer <= 0) {
    executarAtaqueColosso(s, c);
    c.atkEstado = 'espera';
    c.atkTimer = BAL.colossoIntervaloAtk;
    c.avisoAtaque = '';
  }

  // Colisão direta com o corpo do colosso (se houver sobreposição)
  const r = s.rin, e = s.effects;
  const rx = r.x + r.dashOff, ry = r.y - r.h;
  if (overlap(rx, ry, r.w, r.h, c.x, c.y, c.w, c.h, -6)) {
    const protegido = e.invencivel > 0 || e.escudo > 0 || e.atravessa > 0 || e.dash > 0 || r.inv > 0 || e.autoDesvio > 0;
    if (!protegido) {
      danoColossoDireto(s, c);
      if (s.mode !== 'play') return;
    }
  }

  // Recuo automático após timeout para evitar bloqueio infinito
  if (c.lutaT >= BAL.colossoTimeout) {
    c.fase = 'recuo';
    c.avisoAtaque = '';
    c.fala = 'A Maré te chama adiante...';
    c.falaT = 2.0;
  }
}

// ===== DESENHO DOS COLOSSOS E TELEGRAFIA NA HUD =====
function drawPontoFracoRosa(x, y, r, tempo, destaque) {
  const pulso = r + Math.sin(tempo * 10) * 2.5 + (destaque ? 3 : 0);
  ctx.save();
  ctx.fillStyle = 'rgba(255,77,148,0.28)';
  ctx.beginPath();
  ctx.arc(x, y, pulso + 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff4d94';
  ctx.beginPath();
  ctx.arc(x, y, pulso, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd1e6';
  ctx.beginPath();
  ctx.arc(x - pulso * 0.22, y - pulso * 0.22, pulso * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEmparedado(c, s) {
  const x = c.x, y = c.y, w = c.w, h = c.h;
  const ergueEscudo = c.atkEstado === 'telegrafia' ? -10 - Math.sin(s.t * 24) * 3 : 0;

  // Névoa da Maré na base
  ctx.fillStyle = 'rgba(35,10,48,0.65)';
  ctx.beginPath();
  ctx.ellipse(x + w * 0.55, GROUND + 2, w * 0.65, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Corpo principal de blocos de muralha
  ctx.fillStyle = c.hitFlash > 0 ? '#ffd0e6' : c.def.corCorpo;
  ctx.fillRect(x + 22, y + 18, w - 22, h - 18);
  // Ameias no topo
  ctx.fillStyle = c.def.corDetalhe;
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(x + 26 + i * 24, y, 16, 20);
  }
  // Linhas de pedra
  ctx.strokeStyle = 'rgba(25,16,30,0.55)';
  ctx.lineWidth = 2;
  for (let row = 1; row <= 3; row++) {
    ctx.beginPath();
    ctx.moveTo(x + 22, y + 18 + row * 32);
    ctx.lineTo(x + w, y + 18 + row * 32);
    ctx.stroke();
  }

  // Escudo de muralha à frente
  ctx.fillStyle = c.resistFlash > 0 ? '#a995b8' : '#6e5c72';
  ctx.fillRect(x - 6, y + 24 + ergueEscudo, 32, h - 28);
  ctx.fillStyle = '#8b7790';
  ctx.fillRect(x - 6, y + 24 + ergueEscudo, 32, 8);

  // Rachaduras no escudo quando já levou golpe ou abriu janela
  if (c.hp < c.hpMax || c.janelaRosa > 0) {
    ctx.strokeStyle = '#ff6aa8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x + 2, y + 48 + ergueEscudo);
    ctx.lineTo(x + 16, y + 66 + ergueEscudo);
    ctx.lineTo(x + 6, y + 92 + ergueEscudo);
    ctx.lineTo(x + 20, y + 114 + ergueEscudo);
    ctx.stroke();
  }

  // Ponto fraco rosa exposto na fresta
  const pf = pontoFracoColosso(c);
  drawPontoFracoRosa(pf.x, pf.y, pf.r, s.t, c.janelaRosa > 0);
}

function drawArrastao(c, s) {
  const x = c.x, y = c.y, w = c.w, h = c.h;
  const corSeg = c.hitFlash > 0 ? '#ffd0e6' : c.def.corCorpo;
  const corBorda = c.resistFlash > 0 ? '#9ab4cc' : c.def.corDetalhe;

  // 4 segmentos articulados da centopeia
  for (let i = 3; i >= 0; i--) {
    const sx = x + 28 + i * 32;
    const sy = y + 44 + Math.sin(s.t * 9 + i * 1.1) * 7;
    const rw = i === 0 ? 28 : 24;
    const rh = i === 0 ? 26 : 22;

    // Patas sob cada segmento
    ctx.strokeStyle = '#1b2633';
    ctx.lineWidth = 4;
    const passo = Math.sin(s.t * 16 + i * 1.5) * 8;
    ctx.beginPath();
    ctx.moveTo(sx - 6, sy + rh * 0.6);
    ctx.lineTo(sx - 12 + passo, GROUND);
    ctx.moveTo(sx + 6, sy + rh * 0.6);
    ctx.lineTo(sx + 10 - passo, GROUND);
    ctx.stroke();

    ctx.fillStyle = corSeg;
    ctx.beginPath();
    ctx.ellipse(sx, sy, rw, rh, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = corBorda;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Cabeça e suporte da lanterna
  ctx.strokeStyle = '#d4a017';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 28, y + 32);
  ctx.lineTo(x + 14, y + 16);
  ctx.lineTo(x + 14, y + 26);
  ctx.stroke();

  // Lanterna rosa na cabeça (ponto fraco)
  const pf = pontoFracoColosso(c);
  drawPontoFracoRosa(pf.x, pf.y, pf.r, s.t, c.atkEstado === 'telegrafia');

  // Linha de telegrafia indicando altura da pata
  if (c.atkEstado === 'telegrafia') {
    const ty = c.proxAtaqueTipo === 'alto' ? GROUND - 58 : GROUND - 18;
    ctx.save();
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = 'rgba(255,210,70,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 10, ty);
    ctx.lineTo(x - 240, ty);
    ctx.stroke();
    ctx.restore();
  }
}

function drawRasgaChao(c, s) {
  const x = c.x, y = c.y, w = c.w, h = c.h;

  // Fenda escura no solo sob o colosso
  ctx.fillStyle = '#140b18';
  ctx.fillRect(x - 10, GROUND - 4, w + 20, H - GROUND + 4);

  // Bordas/mandíbulas de rocha rachada
  ctx.fillStyle = c.hitFlash > 0 ? '#ffd0e6' : c.def.corCorpo;
  ctx.beginPath();
  ctx.moveTo(x - 8, GROUND);
  ctx.lineTo(x + 14, y + 14);
  ctx.lineTo(x + w * 0.45, y + 4);
  ctx.lineTo(x + w * 0.85, y + 18);
  ctx.lineTo(x + w + 8, GROUND);
  ctx.closePath();
  ctx.fill();

  // Interior rachado escuro
  ctx.fillStyle = '#22141a';
  ctx.beginPath();
  ctx.moveTo(x + 14, GROUND);
  ctx.lineTo(x + 28, y + 32);
  ctx.lineTo(x + w * 0.68, y + 28);
  ctx.lineTo(x + w - 12, GROUND);
  ctx.closePath();
  ctx.fill();

  // Espinhos de terra seca nas bordas
  ctx.fillStyle = c.resistFlash > 0 ? '#b8947e' : c.def.corDetalhe;
  for (let i = 0; i < 4; i++) {
    const sx = x + 6 + i * 32;
    ctx.beginPath();
    ctx.moveTo(sx, y + 22);
    ctx.lineTo(sx + 10, y - 4);
    ctx.lineTo(sx + 20, y + 22);
    ctx.closePath();
    ctx.fill();
  }

  // Coração rosa flutuando na fenda (ponto fraco)
  const pf = pontoFracoColosso(c);
  drawPontoFracoRosa(pf.x, pf.y + Math.sin(s.t * 5) * 3, pf.r, s.t, c.atkEstado === 'telegrafia');

  // Rachadura brilhante no solo durante a telegrafia
  if (c.atkEstado === 'telegrafia') {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,150,70,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 8, GROUND);
    ctx.lineTo(x - 190, GROUND);
    ctx.stroke();
    ctx.restore();
  }
}

const COLOSSO_SPRITE_BASE = {
  emparedado: { prefixo: 'colosso_1_emparedado', flipX: false },
  arrastao: { prefixo: 'colosso_2_arrastao', flipX: true },
  rasga_chao: { prefixo: 'colosso_3_rasga_chao', flipX: false }
};

function drawColossoSprite(c, s) {
  if (typeof SPRITES === 'undefined') return false;
  const cfg = COLOSSO_SPRITE_BASE[c.id];
  if (!cfg) return false;

  let estado = 'parado';
  let frame = Math.floor(c.tempo * 6) % 4;
  if (c.hitFlash > 0) {
    estado = 'dano';
    // Quadro 0 = clarão branco breve, quadro 1 = recuo com rachadura
    frame = c.hitFlash > 0.34 ? 0 : 1;
  } else if (c.atkEstado === 'telegrafia') {
    estado = 'aviso';
    const decorrido = Math.max(0, BAL.colossoTelegrafia - c.atkTimer);
    frame = Math.min(2, Math.floor(decorrido * 6));
  }

  const key = cfg.prefixo + '_' + estado;
  if (!SPRITES.isReady(key)) return false;

  // Ancoragem na base lógica (y = c.y + c.h). Arrastão é espelhado para a cabeça/lanterna encarar Rin à esquerda.
  const anchorX = c.id === 'arrastao' ? c.x + 192 : c.x + c.w / 2;
  const anchorY = c.y + c.h;

  // Sombra/névoa sutil sob a base
  if (c.id === 'emparedado') {
    ctx.fillStyle = 'rgba(35,10,48,0.55)';
    ctx.beginPath();
    ctx.ellipse(c.x + c.w * 0.5, GROUND + 2, 76, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  SPRITES.drawFrame(ctx, key, frame, anchorX, anchorY, { flipX: cfg.flipX });

  if (c.resistFlash > 0) {
    ctx.save();
    ctx.strokeStyle = `rgba(210,190,235,${Math.min(0.8, c.resistFlash * 1.8)})`;
    ctx.lineWidth = 3;
    ctx.strokeRect(Math.round(c.x), Math.round(c.y), Math.round(c.w), Math.round(c.h));
    ctx.restore();
  }

  // Guias visuais de telegrafia preservados sobre o sprite
  if (c.id === 'arrastao' && c.atkEstado === 'telegrafia') {
    const ty = c.proxAtaqueTipo === 'alto' ? GROUND - 58 : GROUND - 18;
    ctx.save();
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = 'rgba(255,210,70,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(c.x - 10, ty);
    ctx.lineTo(c.x - 240, ty);
    ctx.stroke();
    ctx.restore();
  } else if (c.id === 'rasga_chao' && c.atkEstado === 'telegrafia') {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,150,70,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(c.x - 8, GROUND);
    ctx.lineTo(c.x - 190, GROUND);
    ctx.stroke();
    ctx.restore();
  }

  return true;
}

function drawColosso(s) {
  const c = s.colosso;
  if (!c || c.fase === 'aviso') return;

  ctx.save();
  if (c.fase === 'derrota') {
    ctx.globalAlpha = Math.max(0.15, c.faseT / 1.4);
  }
  if (!drawColossoSprite(c, s)) {
    if (c.id === 'emparedado') drawEmparedado(c, s);
    else if (c.id === 'arrastao') drawArrastao(c, s);
    else drawRasgaChao(c, s);
  }

  // Marcador "!" pulsante acima do colosso durante telegrafia de ataque
  if (c.fase === 'luta' && c.atkEstado === 'telegrafia') {
    const ax = c.x + c.w * 0.35;
    const ay = c.y - 26;
    const pulso = 0.7 + 0.3 * Math.abs(Math.sin(s.t * 14));
    ctx.fillStyle = `rgba(255,190,40,${pulso})`;
    ctx.beginPath();
    ctx.arc(ax, ay, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d1024';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', ax, ay + 7);
  }

  // Balão de fala curto acima/à esquerda do colosso
  if (c.fala && c.falaT > 0 && c.x < W + 40) {
    const a = Math.min(1, c.falaT * 1.4);
    ctx.globalAlpha = Math.min(ctx.globalAlpha, a);
    ctx.font = 'italic 12px sans-serif';
    const tw = Math.min(260, ctx.measureText(c.fala).width + 20);
    const bx = Math.min(W - tw - 12, Math.max(180, c.x + c.w / 2 - tw / 2));
    const by = Math.max(122, c.y - 34);
    ctx.fillStyle = 'rgba(18,10,28,0.82)';
    ctx.fillRect(bx, by, tw, 24);
    ctx.strokeStyle = 'rgba(255,120,185,0.65)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx, by, tw, 24);
    ctx.fillStyle = '#f5e6ff';
    ctx.textAlign = 'center';
    ctx.fillText(c.fala, bx + tw / 2, by + 16, tw - 12);
  }
  ctx.restore();
}

function drawColossoHUD(s) {
  // Banner de vitória / linha da carta revelada
  if (s.bannerColosso) {
    const b = s.bannerColosso;
    const a = b.t > b.life - 0.6 ? Math.max(0, (b.life - b.t) / 0.6) : 1;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(22,12,34,0.86)';
    ctx.fillRect(210, 52, 540, 52);
    ctx.strokeStyle = b.cor;
    ctx.lineWidth = 2;
    ctx.strokeRect(210, 52, 540, 52);
    ctx.fillStyle = b.cor;
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.titulo, W / 2, 72, 520);
    ctx.fillStyle = '#f2e8ff';
    ctx.font = 'italic 12px sans-serif';
    ctx.fillText(b.subtitulo, W / 2, 93, 520);
    ctx.restore();
  }

  const c = s.colosso;
  if (!c) return;

  ctx.save();
  // Fase de aviso antes da entrada
  if (c.fase === 'aviso') {
    const pulso = 0.72 + 0.28 * Math.abs(Math.sin(s.t * 10));
    ctx.fillStyle = 'rgba(24,10,34,0.88)';
    ctx.fillRect(220, 54, 520, 58);
    ctx.strokeStyle = `rgba(255,95,165,${pulso})`;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(220, 54, 520, 58);
    ctx.fillStyle = '#ff94c8';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('UM COLOSSO SE ERGUE DA MARÉ', W / 2, 76);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(c.nome.toUpperCase() + '  •  PONTO FRACO: ' + c.poderNome.toUpperCase(), W / 2, 99);
    ctx.restore();
    return;
  }

  if (c.fase === 'entrada' || c.fase === 'luta') {
    // Barra superior central do colosso + indicação do poder que o fere
    const px = 250, py = 48, pw = 460, ph = 54;
    ctx.fillStyle = 'rgba(18,10,28,0.82)';
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = c.hitFlash > 0 ? '#fff' : '#ff4d94';
    ctx.lineWidth = 2;
    ctx.strokeRect(px, py, pw, ph);

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('COLOSSO: ' + c.nome.toUpperCase(), px + 12, py + 17);

    // Segmentos de vida rosa
    const segW = 72, segH = 12, gap = 6;
    const totalW = c.hpMax * segW + (c.hpMax - 1) * gap;
    const bx = px + pw - 12 - totalW;
    for (let i = 0; i < c.hpMax; i++) {
      ctx.fillStyle = i < c.hp ? '#ff4d94' : 'rgba(255,255,255,0.16)';
      ctx.fillRect(bx + i * (segW + gap), py + 7, segW, segH);
    }

    // Indicação explícita do poder que o fere
    ctx.fillStyle = c.def.corAura;
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PONTO FRACO (ROSA): ' + c.def.poderDica, W / 2, py + 41, pw - 20);

    // Faixa de telegrafia antes do ataque (ou aviso de poder errado)
    if (c.avisoErro) {
      ctx.fillStyle = 'rgba(130,24,48,0.92)';
      ctx.fillRect(280, py + ph + 4, 400, 24);
      ctx.strokeStyle = '#ff7096';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(280, py + ph + 4, 400, 24);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(c.avisoErro.txt, W / 2, py + ph + 20, 388);
    } else if (c.fase === 'luta' && c.atkEstado === 'telegrafia' && c.avisoAtaque) {
      const p = 0.75 + 0.25 * Math.abs(Math.sin(s.t * 16));
      ctx.fillStyle = `rgba(235,140,25,${p})`;
      ctx.fillRect(275, py + ph + 4, 410, 24);
      ctx.fillStyle = '#1b0f26';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('! ATAQUE: ' + c.avisoAtaque + ' !', W / 2, py + ph + 20, 398);
    }
  }
  ctx.restore();
}
