'use strict';

// ===== DESENHO =====
function animTempoVisual(s) {
  if (s.mode === 'start') {
    return typeof performance !== 'undefined' ? performance.now() / 1000 : 0;
  }
  return s.t;
}

function modPos(v, m) {
  return ((v % m) + m) % m;
}

function drawBg(s) {
  ctx.imageSmoothingEnabled = false;
  const temSprites = typeof SPRITES !== 'undefined';

  // Céu fixo (960x400)
  if (!temSprites || !SPRITES.drawFrame(ctx, 'cenario_ceu', 0, 0, H)) {
    const g = ctx.createLinearGradient(0, 0, 0, GROUND);
    g.addColorStop(0, '#2b1d3a'); g.addColorStop(1, '#7a4a5a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, GROUND);
  }

  // Nuvens em parallax 0.05 (topo em y=20 -> pivô [0,180] em y=200)
  if (temSprites && SPRITES.isReady('cenario_nuvens')) {
    const offN = Math.floor(modPos(s.bg * 0.05, 960));
    SPRITES.drawFrame(ctx, 'cenario_nuvens', 0, -offN, 200);
    SPRITES.drawFrame(ctx, 'cenario_nuvens', 0, -offN + 960, 200);
  }

  // Muralhas ao fundo em parallax 0.15 (base em y=340)
  if (temSprites && SPRITES.isReady('cenario_muralhas_longe')) {
    const offL = Math.floor(modPos(s.bg * 0.15, 960));
    SPRITES.drawFrame(ctx, 'cenario_muralhas_longe', 0, -offL, GROUND);
    SPRITES.drawFrame(ctx, 'cenario_muralhas_longe', 0, -offL + 960, GROUND);
  } else {
    const off = (s.bg * 0.2) % 240;
    ctx.fillStyle = '#3b2a4a';
    for (let x = -off; x < W + 240; x += 240) {
      ctx.fillRect(x, GROUND - 110, 240, 110);
      for (let k = 0; k < 240; k += 30) ctx.fillRect(x + k, GROUND - 122, 15, 12);
      ctx.fillRect(x + 90, GROUND - 170, 50, 60);
      ctx.fillRect(x + 85, GROUND - 182, 12, 12);
      ctx.fillRect(x + 109, GROUND - 182, 12, 12);
      ctx.fillRect(x + 133, GROUND - 182, 12, 12);
    }
  }

  // Muralhas próximas em parallax 0.35 (base em y=340)
  if (temSprites && SPRITES.isReady('cenario_muralhas_perto')) {
    const offP = Math.floor(modPos(s.bg * 0.35, 960));
    SPRITES.drawFrame(ctx, 'cenario_muralhas_perto', 0, -offP, GROUND);
    SPRITES.drawFrame(ctx, 'cenario_muralhas_perto', 0, -offP + 960, GROUND);
  } else {
    const off2 = (s.bg * 0.5) % 320;
    ctx.fillStyle = '#4a3045';
    for (let x = -off2; x < W + 320; x += 320) {
      ctx.fillRect(x, GROUND - 60, 200, 60);
      for (let k = 0; k < 200; k += 25) ctx.fillRect(x + k, GROUND - 70, 12, 10);
    }
  }

  // Chão em tile 64x60 com parallax 1.0 (topo em y=340)
  if (temSprites && SPRITES.isReady('cenario_chao')) {
    const offC = Math.floor(modPos(s.bg, 64));
    for (let x = -offC; x < W + 64; x += 64) {
      SPRITES.drawFrame(ctx, 'cenario_chao', 0, x, GROUND);
    }
  } else {
    ctx.fillStyle = '#2a1f1a'; ctx.fillRect(0, GROUND, W, H - GROUND);
    ctx.fillStyle = '#3a2a20';
    const off3 = s.bg % 40;
    for (let x = -off3; x < W; x += 40) ctx.fillRect(x, GROUND + 8, 20, 4);
  }

  if (worldMult(s) > 1) {
    ctx.strokeStyle = s.effects.oito_brasas > 0 ? 'rgba(255,120,100,.3)' : 'rgba(255,255,255,.25)';
    ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const y = 40 + ((i * 53 + s.t * 900) % (GROUND - 40));
      const x = W - ((i * 137 + s.t * 1600) % W);
      ctx.moveTo(x, y); ctx.lineTo(x + 80, y);
    }
    ctx.stroke();
  }
  const kCupula = cupulaSuave(s);
  if (kCupula > 0.01) {
    ctx.fillStyle = `rgba(60,175,220,${0.08 * kCupula})`;
    ctx.fillRect(0, 0, W, H);
  }
}

function zigzag(x1, y1, x2, y2, n, amp) {
  ctx.beginPath(); ctx.moveTo(x1, y1);
  for (let i = 1; i < n; i++) {
    const k = i / n;
    ctx.lineTo(x1 + (x2 - x1) * k + (Math.random() - .5) * amp, y1 + (y2 - y1) * k + (Math.random() - .5) * amp);
  }
  ctx.lineTo(x2, y2); ctx.stroke();
}

function escolherSpriteRin(s) {
  const r = s.rin;
  if (s.mode === 'start') {
    const t = animTempoVisual(s);
    return { key: 'rin_parada', frame: Math.floor(t * 4) % 4 };
  }
  if (s.mode === 'over') {
    return { key: 'rin_gameover', frame: Math.min(5, Math.floor(s.overT * 8)) };
  }
  if (r.hurtT >= 0) {
    const frame = r.hurtT < 0.08 ? 0 : (r.hurtT < 0.165 ? 1 : 2);
    return { key: 'rin_dano', frame };
  }
  if (r.powerT >= 0 && r.onGround && !r.duck) {
    return { key: 'rin_poder', frame: r.powerT < 0.07 ? 0 : 1 };
  }
  if (!r.onGround) {
    const frame = r.vy < -200 ? 0 : (r.vy > 200 ? 2 : 1);
    return { key: 'rin_pular', frame };
  }
  if (r.duck) {
    const idx = Math.floor((r.duckT || 0) * 10);
    const frame = idx < 2 ? idx : 2 + ((idx - 2) % 2);
    return { key: 'rin_abaixar', frame };
  }
  if (r.landT >= 0) {
    return { key: 'rin_aterrissar', frame: Math.min(1, Math.floor(r.landT * 15)) };
  }
  return { key: 'rin_correr', frame: Math.floor(r.runPhase || 0) % 8 };
}

function drawRin(s) {
  const r = s.rin, e = s.effects, x = r.x + r.dashOff, y = r.y - r.h;
  const temSprites = typeof SPRITES !== 'undefined';

  // aura vermelha das Oito Brasas
  if (e.oito_brasas > 0) {
    const p = 0.35 + Math.sin(s.t * 18) * 0.15;
    ctx.fillStyle = `rgba(255,40,30,${p * 0.5})`;
    ctx.beginPath(); ctx.ellipse(x + r.w / 2, y + r.h / 2, r.w * 0.9 + Math.sin(s.t * 30) * 3, r.h * 0.75, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `rgba(255,90,60,${p + 0.3})`; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const fx = x + Math.random() * r.w;
      ctx.beginPath(); ctx.moveTo(fx, y + r.h); ctx.lineTo(fx + (Math.random() - .5) * 8, y - 10 - Math.random() * 20); ctx.stroke();
    }
  }
  // rastro elétrico azul do Passo-Relâmpago
  if (e.autoDesvio > 0) {
    for (let i = 3; i >= 1; i--) { ctx.fillStyle = `rgba(90,160,255,${0.12 * (4 - i)})`; ctx.fillRect(x - i * 16, y, r.w, r.h); }
    ctx.strokeStyle = 'rgba(150,210,255,.9)'; ctx.lineWidth = 2;
    zigzag(x - 60, y + r.h * 0.3, x, y + r.h * 0.4, 6, 10);
    zigzag(x - 50, y + r.h * 0.8, x, y + r.h * 0.7, 5, 10);
  }
  // rastro do dash / turbina
  if (e.dash > 0 || e.atravessa > 0) {
    for (let i = 3; i >= 1; i--) { ctx.fillStyle = `rgba(255,200,80,${0.12 * (4 - i)})`; ctx.fillRect(x - i * 14, y, r.w, r.h); }
  }
  // jato / faixa de água sob a Rin (Prancha d'Água)
  if (e.prancha_dagua > 0) {
    const wy = r.y;
    const piscaAgua = e.prancha_dagua < 0.8 && Math.floor(s.t * 14) % 2 === 0;
    ctx.save();
    if (piscaAgua) ctx.globalAlpha = 0.55;
    const grad = ctx.createLinearGradient(x - 78, wy, x + r.w + 22, wy);
    grad.addColorStop(0, 'rgba(47,140,240,0)');
    grad.addColorStop(0.35, 'rgba(47,140,240,0.85)');
    grad.addColorStop(0.85, 'rgba(90,195,255,0.95)');
    grad.addColorStop(1, 'rgba(215,245,255,0.95)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x - 78, wy + 5);
    for (let dx = -72; dx <= r.w + 18; dx += 12) {
      const onda = Math.sin(s.t * 24 + dx * 0.14) * 2.5;
      ctx.lineTo(x + dx, wy - 7 + onda);
    }
    ctx.quadraticCurveTo(x + r.w + 26, wy - 10, x + r.w + 18, wy + 5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(235,250,255,0.95)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x - 42, wy - 4);
    for (let dx = -36; dx <= r.w + 16; dx += 10) {
      const onda = Math.sin(s.t * 24 + dx * 0.14) * 2;
      ctx.lineTo(x + dx, wy - 7 + onda);
    }
    ctx.stroke();
    ctx.restore();
  }

  const pisca = r.inv > 0 && Math.floor(s.t * 20) % 2 === 0;
  const tremorX = s.lockedHP && s.mode === 'play' ? Math.round(Math.sin(s.t * 45)) : 0;
  ctx.save();
  if (pisca) ctx.globalAlpha = 0.25;
  if (e.atravessa > 0) { ctx.shadowColor = '#ffb030'; ctx.shadowBlur = 18; }
  else if (e.oito_brasas > 0) { ctx.shadowColor = '#ff3020'; ctx.shadowBlur = 22; }
  else if (e.prancha_dagua > 0) { ctx.shadowColor = '#2f8cf0'; ctx.shadowBlur = 14; }
  else if (e.revelar > 0) { ctx.shadowColor = '#c48cff'; ctx.shadowBlur = 12; }

  const sel = escolherSpriteRin(s);
  const desenhouSprite = temSprites && SPRITES.drawFrame(ctx, sel.key, sel.frame, x + r.w / 2 + tremorX, r.y);
  if (!desenhouSprite) {
    ctx.fillStyle = e.engasgado > 0 ? '#b8b0a0' : e.oito_brasas > 0 ? '#ffd6cc' : '#f2e6d0';
    ctx.fillRect(x + tremorX, y, r.w, r.h);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#c33'; ctx.fillRect(x + tremorX - 14, y + 8 + Math.sin(s.t * 20) * 3, 18, 6);
    ctx.fillStyle = e.revelar > 0 ? '#d9a0ff' : '#222'; ctx.fillRect(x + tremorX + r.w - 10, y + 10, 4, 4);
    ctx.fillStyle = '#6a4a2a'; ctx.fillRect(x + tremorX - 6, y + r.h * 0.45, 8, 14);
  }
  ctx.restore();

  const kCupula = cupulaSuave(s);
  if (kCupula > 0.01) {
    const cx = x + r.w / 2, cy = y + r.h / 2;
    const raio = BAL.cupula_instanteRaio;
    ctx.save();
    const grad = ctx.createRadialGradient(cx, cy, 48, cx, cy, raio);
    grad.addColorStop(0, `rgba(120,230,255,${0.14 * kCupula})`);
    grad.addColorStop(0.65, `rgba(70,190,235,${0.08 * kCupula})`);
    grad.addColorStop(1, 'rgba(70,190,235,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(cx, cy, raio, 0, Math.PI * 2); ctx.fill();
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -s.t * 28;
    ctx.strokeStyle = `rgba(140,235,255,${0.35 * kCupula})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, raio + Math.sin(s.t * 4) * 3, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  if (e.escudo > 0) {
    const cx = x + r.w / 2, cy = y + r.h / 2;
    const a = e.escudo < 1 ? (Math.floor(s.t * 12) % 2 ? 0.2 : 0.6) : 0.55;
    ctx.strokeStyle = `rgba(120,230,255,${a})`; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy, 48 + Math.sin(s.t * 8) * 3, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = `rgba(120,230,255,${a * 0.25})`; ctx.fill();
  }
  if (e.engasgado > 0) {
    ctx.fillStyle = '#ccc'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('ENGASGADO ' + e.engasgado.toFixed(1) + 's', x + r.w / 2, y - 14);
  }
}

// Vigília de Ferro: contorno nos obstáculos visíveis + alerta dos que ainda vão entrar
function drawVigilia(s) {
  if (s.effects.revelar <= 0) return;
  ctx.save();
  ctx.setLineDash([6, 4]); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(220,170,255,.95)';
  for (const o of s.obs) {
    if (o.dead || o.x > W) continue;
    ctx.strokeRect(o.x - 4, o.y - 4, o.w + 8, o.h + 8);
  }
  ctx.setLineDash([]);
  ctx.textAlign = 'center'; ctx.font = 'bold 13px sans-serif';
  for (const o of s.obs) {
    if (o.dead || o.x <= W) continue;
    const d = o.x - W, ix = 730 + 90 * Math.min(1, d / 600), iy = o.fly ? 150 : 205;
    const a = 0.5 + 0.5 * Math.abs(Math.sin(s.t * 6));
    ctx.fillStyle = `rgba(200,130,255,${a})`;
    ctx.beginPath();
    if (o.fly) { ctx.moveTo(ix - 12, iy - 10); ctx.lineTo(ix + 12, iy - 10); ctx.lineTo(ix, iy + 8); }
    else { ctx.moveTo(ix - 12, iy + 8); ctx.lineTo(ix + 12, iy + 8); ctx.lineTo(ix, iy - 10); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff';
    const acao = o.fly ? 'abaixe ' : o.tipo === 'buraco' ? 'buraco ' : o.tipo === 'espinhos' ? 'espinhos ' : 'pule ';
    ctx.fillText(acao + Math.round(d / 50) + 'm', ix, iy + 26);
  }
  ctx.restore();
}

function drawBar(x, y, w, v, max, cor, label) {
  ctx.fillStyle = '#fff'; ctx.font = 'bold 16px monospace'; ctx.textAlign = 'left';
  ctx.fillText(label, x, y + 14);
  const bx = x + 52;
  ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(bx, y, w, 18);
  ctx.fillStyle = cor; ctx.fillRect(bx, y, w * Math.max(0, v) / max, 18);
  return bx;
}

function efeitoAtivo(s, id) {
  const e = s.effects;
  if (id === 'cupula_instante') return e.escudo / BAL.cupula_instanteDur;
  if (id === 'turbina') return e.atravessa / BAL.forteDur;
  if (id === 'oito_brasas') return e.oito_brasas / BAL.oito_brasasDur;
  if (id === 'passo_relampago') return e.autoDesvio / BAL.passo_relampagoDur;
  if (id === 'vigilia_ferro') return e.revelar / BAL.vigilia_ferroDur;
  if (id === 'prancha_dagua') return e.prancha_dagua / BAL.prancha_daguaDur;
  return 0;
}

function drawButtons(s) {
  const maxW = BR * 1.78;
  const temSprites = typeof SPRITES !== 'undefined';

  for (const b of BTNS) {
    const ok = pronto(s, b.id);
    const iconKey = temSprites && SPRITES.powerIcons ? SPRITES.powerIcons[b.id] : null;
    const temIcone = Boolean(iconKey && SPRITES.isReady(iconKey));

    ctx.save();
    if (temIcone) {
      // Base circular preserva a área visual de toque (BR = 42) sob o ícone 64x64 em 1:1
      ctx.globalAlpha = ok ? 0.55 : 0.25;
      ctx.fillStyle = b.cor; ctx.beginPath(); ctx.arc(b.x, b.y, BR, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = ok ? 1 : 0.42;
      SPRITES.drawFrame(ctx, iconKey, 0, b.x, b.y);
      ctx.globalAlpha = 1;
    } else {
      ctx.globalAlpha = ok ? 0.9 : 0.4;
      ctx.fillStyle = b.cor; ctx.beginPath(); ctx.arc(b.x, b.y, BR, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }

    if (b.id === 'turbina' && s.cd.turbina > 0) {
      ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.moveTo(b.x, b.y);
      ctx.arc(b.x, b.y, BR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (s.cd.turbina / BAL.turbinaCd));
      ctx.closePath(); ctx.fill();
    }
    if (b.id === 'oito_brasas' && s.lockedHP) {
      ctx.fillStyle = 'rgba(60,0,0,.55)'; ctx.beginPath(); ctx.arc(b.x, b.y, BR, 0, Math.PI * 2); ctx.fill();
    }
    if (s.effects.engasgado > 0) {
      ctx.fillStyle = 'rgba(20,20,20,.6)'; ctx.beginPath(); ctx.arc(b.x, b.y, BR, 0, Math.PI * 2); ctx.fill();
    }
    if (b.id === 'turbina' && s.turbinaHold) {
      const p = Math.min(1, s.turbinaHold.t / BAL.forteCarga);
      ctx.strokeStyle = p >= 1 ? '#fff' : '#ffe08a'; ctx.lineWidth = 7; ctx.beginPath();
      ctx.arc(b.x, b.y, BR + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p); ctx.stroke();
    }
    const ativo = efeitoAtivo(s, b.id);
    if (ativo > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 4; ctx.beginPath();
      ctx.arc(b.x, b.y, BR + 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ativo); ctx.stroke();
    }
    if (s.colosso && (s.colosso.fase === 'luta' || s.colosso.fase === 'entrada') && s.colosso.poder === b.id) {
      const p = 0.55 + 0.45 * Math.abs(Math.sin(s.t * 8));
      ctx.strokeStyle = `rgba(255,95,165,${p})`; ctx.lineWidth = 4; ctx.beginPath();
      ctx.arc(b.x, b.y, BR + 6, 0, Math.PI * 2); ctx.stroke();
    }

    if (temIcone) {
      // Etiqueta compacta de custo de Eco na base do botão sem obstruir o ícone
      ctx.fillStyle = 'rgba(18,12,28,.82)';
      ctx.fillRect(Math.round(b.x - 16), Math.round(b.y + 22), 32, 14);
      ctx.fillStyle = ok ? '#f4ebd0' : '#a8a0b0';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(b.custo), b.x, b.y + 33);
    } else {
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
      if (b.nome.includes(' ') || b.nome.includes('-')) {
        let l1, l2;
        if (b.nome.includes(' ')) {
          const partes = b.nome.split(' ');
          l1 = partes[0];
          l2 = partes.slice(1).join(' ');
        } else {
          const i = b.nome.indexOf('-');
          l1 = b.nome.slice(0, i + 1);
          l2 = b.nome.slice(i + 1);
        }
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText(l1, b.x, b.y - 10, maxW);
        ctx.fillText(l2, b.x, b.y + 3, maxW);
        ctx.font = '11px sans-serif';
        ctx.fillText(b.custo + ' eco', b.x, b.y + 18, maxW);
      } else {
        ctx.font = 'bold 12px sans-serif'; ctx.fillText(b.nome, b.x, b.y + 1, maxW);
        ctx.font = '11px sans-serif'; ctx.fillText(b.custo + ' eco', b.x, b.y + 16, maxW);
      }
    }
    ctx.restore();
  }
}

function drawHUD(s) {
  const corVida = s.lockedHP ? (Math.floor(s.t * 6) % 2 ? '#f33' : '#900') : (s.hp > 34 ? '#6e6' : '#e94');
  drawBar(70, 14, 180, s.lockedHP ? Math.max(s.hp, 3) : s.hp, HP_MAX, corVida, 'VIDA');
  if (s.lockedHP) {
    ctx.fillStyle = '#f88'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(
      '1% — próximo golpe é fatal  •  destrava: ' + (BAL.destravaOrbes - s.lockOrbs) + ' orbes ou ' +
      Math.ceil(BAL.destravaTempo - s.lockT) + 's',
      122, 48
    );
  }
  const ex = drawBar(320, 14, 220, s.eco, ECO_MAX, s.eco >= BAL.turbinaCusto ? '#6ff' : '#399', 'ECO');
  ctx.fillStyle = 'rgba(255,255,255,.8)';
  for (const c of [BAL.turbinaCusto, BAL.prancha_daguaCusto, BAL.vigilia_ferroCusto, BAL.estrondoCusto, BAL.cupula_instanteCusto, BAL.passo_relampagoCusto, BAL.forteCusto, BAL.oito_brasasCusto]) {
    ctx.fillRect(ex + 220 * c / ECO_MAX, 11, 2, 24);
  }
  // ícone "atravessa um" da Vigília de Ferro
  if (s.atravessaUm > 0) {
    const ix = 618, iy = 23;
    ctx.fillStyle = '#c48cff'; ctx.beginPath();
    ctx.moveTo(ix, iy - 11); ctx.lineTo(ix + 11, iy); ctx.lineTo(ix, iy + 11); ctx.lineTo(ix - 11, iy); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ix - 5, iy); ctx.lineTo(ix + 5, iy); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('x' + s.atravessaUm, ix + 14, iy + 4);
  }
  ctx.fillStyle = '#fff'; ctx.font = 'bold 20px monospace'; ctx.textAlign = 'right';
  ctx.fillText(String(Math.floor(s.score)).padStart(5, '0') + '  REC ' + String(best).padStart(5, '0'), W - 16, 30);
  if (typeof drawColossoHUD === 'function') drawColossoHUD(s);
}

function drawMuteButton() {
  if (typeof MUTE_BTN === 'undefined') return;
  const m = MUTE_BTN;
  const mudo = typeof audio !== 'undefined' && audio.isMuted();
  const r = 8;
  ctx.save();
  ctx.fillStyle = mudo ? 'rgba(65,24,34,.82)' : 'rgba(20,34,48,.78)';
  ctx.strokeStyle = mudo ? 'rgba(255,120,130,.85)' : 'rgba(120,230,255,.8)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(m.x + r, m.y);
  ctx.lineTo(m.x + m.w - r, m.y);
  ctx.quadraticCurveTo(m.x + m.w, m.y, m.x + m.w, m.y + r);
  ctx.lineTo(m.x + m.w, m.y + m.h - r);
  ctx.quadraticCurveTo(m.x + m.w, m.y + m.h, m.x + m.w - r, m.y + m.h);
  ctx.lineTo(m.x + r, m.y + m.h);
  ctx.quadraticCurveTo(m.x, m.y + m.h, m.x, m.y + m.h - r);
  ctx.lineTo(m.x, m.y + r);
  ctx.quadraticCurveTo(m.x, m.y, m.x + r, m.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Ícone de alto-falante
  const sx = m.x + 12, cy = m.y + m.h / 2;
  ctx.fillStyle = mudo ? '#f9a8b2' : '#9cf3ff';
  ctx.beginPath();
  ctx.moveTo(sx, cy - 3.5);
  ctx.lineTo(sx + 4, cy - 3.5);
  ctx.lineTo(sx + 9, cy - 7.5);
  ctx.lineTo(sx + 9, cy + 7.5);
  ctx.lineTo(sx + 4, cy + 3.5);
  ctx.lineTo(sx, cy + 3.5);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = mudo ? '#ff7c8a' : '#9cf3ff';
  ctx.lineWidth = 1.8;
  if (mudo) {
    ctx.beginPath();
    ctx.moveTo(sx + 12, cy - 4.5); ctx.lineTo(sx + 19, cy + 4.5);
    ctx.moveTo(sx + 19, cy - 4.5); ctx.lineTo(sx + 12, cy + 4.5);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(sx + 10, cy, 4.5, -Math.PI / 3, Math.PI / 3);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sx + 10, cy, 8, -Math.PI / 3, Math.PI / 3);
    ctx.stroke();
  }

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(mudo ? 'MUDO' : 'SOM', m.x + 36, cy + 0.5);
  ctx.restore();
}

function drawObstacle(s, o) {
  const temSprites = typeof SPRITES !== 'undefined';
  const tObs = s.t + (o.animOff || 0);
  const cx = o.x + o.w / 2;

  if (o.tipo === 'colosso_bloco') {
    if (!temSprites || !SPRITES.drawFrame(ctx, 'obstaculo_muralha', 0, cx, o.y + o.h)) {
      ctx.fillStyle = '#5c4a60'; ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.fillStyle = '#8b7490'; ctx.fillRect(o.x, o.y, o.w, 6);
      ctx.strokeStyle = '#ff6aa8'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(o.x + 8, o.y + 8); ctx.lineTo(o.x + o.w - 10, o.y + o.h - 10);
      ctx.moveTo(o.x + o.w - 12, o.y + 10); ctx.lineTo(o.x + 12, o.y + o.h - 12);
      ctx.stroke();
    }
    return;
  }

  if (o.tipo === 'colosso_pata') {
    // Sem sprite dedicado no manifest v1: mantém fallback vetorial
    ctx.fillStyle = '#243547'; ctx.fillRect(o.x, o.y, o.w, o.h);
    ctx.fillStyle = '#5e7e99'; ctx.fillRect(o.x, o.y, o.w, 5);
    ctx.fillStyle = '#ff6aa8'; ctx.fillRect(o.x + 4, o.y + o.h / 2 - 3, 8, 6);
    return;
  }

  if (o.fly) {
    if (o.visual === 'viga' && temSprites && SPRITES.drawFrame(ctx, 'obstaculo_viga', Math.floor(tObs * 6) % 3, cx, GROUND)) {
      return;
    }
    if (temSprites && SPRITES.drawFrame(ctx, 'obstaculo_mariposa', Math.floor(tObs * 10) % 4, cx, o.y + o.h / 2)) {
      return;
    }
    ctx.fillStyle = '#1b0f26'; ctx.fillRect(o.x, o.y, o.w, o.h);
    ctx.fillStyle = '#c4f'; ctx.fillRect(o.x + 6, o.y + 12, 6, 6);
    return;
  }

  if (o.tipo === 'buraco') {
    if (temSprites && SPRITES.isReady('obstaculo_fosso')) {
      const frame = Math.floor(tObs * 4) % 2;
      const topY = GROUND - 6;
      if (o.w > 64) {
        const rx = Math.round(o.x);
        const rw = Math.round(o.w);
        ctx.fillStyle = '#2A1F3D';
        ctx.fillRect(rx + 32, GROUND, rw - 64, H - GROUND);
        ctx.fillStyle = '#FF4D6D';
        ctx.fillRect(rx + 32, GROUND, rw - 64, 1);
        SPRITES.drawSlice(ctx, 'obstaculo_fosso', frame, 0, 32, rx, topY);
        SPRITES.drawSlice(ctx, 'obstaculo_fosso', frame, 32, 32, rx + rw - 32, topY);
      } else {
        SPRITES.drawFrame(ctx, 'obstaculo_fosso', frame, cx, GROUND);
      }
      return;
    }
    const gp = ctx.createLinearGradient(0, GROUND, 0, H);
    gp.addColorStop(0, '#180e24'); gp.addColorStop(1, '#08040d');
    ctx.fillStyle = gp;
    ctx.fillRect(o.x, GROUND, o.w, H - GROUND);
    ctx.fillStyle = '#5a4236';
    ctx.fillRect(o.x - 2, GROUND - 2, 5, 10);
    ctx.fillRect(o.x + o.w - 3, GROUND - 2, 5, 10);
    ctx.fillStyle = '#ff4d6d';
    ctx.fillRect(o.x, GROUND - 1, o.w, 3);
    return;
  }

  if (o.tipo === 'espinhos') {
    if (temSprites && SPRITES.isReady('obstaculo_estacas')) {
      const frame = Math.floor(tObs * 2) % 2;
      if (o.w <= 56) {
        SPRITES.drawFrame(ctx, 'obstaculo_estacas', frame, cx, GROUND);
      } else {
        SPRITES.drawFrame(ctx, 'obstaculo_estacas', frame, o.x + 24, GROUND);
        SPRITES.drawFrame(ctx, 'obstaculo_estacas', frame, o.x + o.w - 24, GROUND);
      }
      return;
    }
    ctx.fillStyle = '#3b3240';
    ctx.fillRect(o.x, GROUND - 5, o.w, 5);
    const n = Math.max(3, Math.round(o.w / 13));
    const sw = o.w / n;
    for (let i = 0; i < n; i++) {
      const sx = o.x + i * sw;
      ctx.fillStyle = '#7e7388';
      ctx.beginPath();
      ctx.moveTo(sx + 1, GROUND - 4);
      ctx.lineTo(sx + sw / 2, o.y);
      ctx.lineTo(sx + sw - 1, GROUND - 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ff4d6d';
      ctx.beginPath();
      ctx.moveTo(sx + sw / 2 - 2.5, o.y + 6);
      ctx.lineTo(sx + sw / 2, o.y);
      ctx.lineTo(sx + sw / 2 + 2.5, o.y + 6);
      ctx.closePath();
      ctx.fill();
    }
    return;
  }

  // Obstáculo de chão (muralha, carroça, lesma ou sapo) mantendo hitbox lógica
  if (temSprites) {
    const v = o.visual || 'muralha';
    let key = 'obstaculo_muralha';
    let frame = 0;
    if (v === 'carroca') {
      key = 'obstaculo_carroca';
      frame = Math.floor(tObs * 6) % 2;
    } else if (v === 'lesma') {
      key = 'obstaculo_lesma';
      frame = Math.floor(tObs * 8) % 4;
    } else if (v === 'sapo') {
      key = 'obstaculo_sapo';
      const ciclo = Math.floor(tObs * 10) % 10;
      frame = ciclo < 6 ? ciclo : 0;
    }
    if (SPRITES.drawFrame(ctx, key, frame, cx, o.y + o.h)) {
      return;
    }
  }
  ctx.fillStyle = '#5a3a2a'; ctx.fillRect(o.x, o.y, o.w, o.h);
  ctx.fillStyle = '#8a5a3a'; ctx.fillRect(o.x, o.y, o.w, 6);
}

function drawMare(s) {
  const temSprites = typeof SPRITES !== 'undefined';
  if (temSprites && SPRITES.isReady('cenario_mare')) {
    const t = animTempoVisual(s);
    const frame = Math.floor(t * 6) % 4;
    let mareX;
    if (s.mode === 'over') {
      mareX = Math.min(-16, -110 + s.overT * 130);
    } else {
      const perigo = s.lockedHP ? 1 : Math.max(0, Math.min(1, 1 - s.hp / HP_MAX));
      mareX = -118 + perigo * 36;
    }
    SPRITES.drawFrame(ctx, 'cenario_mare', frame, mareX, H);
    return;
  }
  ctx.fillStyle = 'rgba(30,0,40,0.85)'; ctx.beginPath(); ctx.moveTo(0, 0);
  for (let y = 0; y <= H; y += 20) ctx.lineTo(40 + Math.sin(y * 0.05 + s.t * 4) * 14, y);
  ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
}

function draw() {
  const s = state;
  const temSprites = typeof SPRITES !== 'undefined';
  ctx.imageSmoothingEnabled = false;
  drawBg(s);

  // Orbes de Eco
  for (let i = 0; i < s.orbs.length; i++) {
    const o = s.orbs[i];
    const oy = o.y + Math.sin(s.t * 6 + o.x * 0.02) * 4;
    if (!temSprites || !SPRITES.drawFrame(ctx, 'orbe_eco', (Math.floor(s.t * 10) + i) % 6, o.x, oy)) {
      ctx.fillStyle = '#7ff';
      ctx.beginPath(); ctx.arc(o.x, oy, 9, 0, Math.PI * 2); ctx.fill();
    }
  }

  for (const o of s.obs) {
    ctx.save(); if (o.ghost) ctx.globalAlpha = 0.35;
    drawObstacle(s, o);
    const kCupulaObs = cupulaSuave(s);
    if (kCupulaObs > 0.01 && cupulaFatorLocal(s, o.x + o.w / 2, o.y + o.h / 2) < 0.99) {
      ctx.strokeStyle = `rgba(140,235,255,${0.55 * kCupulaObs})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(o.x - 2, o.y - 2, o.w + 4, o.h + 4);
    }
    ctx.restore();
  }

  if (typeof drawColosso === 'function') drawColosso(s);
  drawRin(s);

  for (const f of s.fx) {
    const a = Math.max(0, 1 - f.t / f.life);
    if (f.type === 'sprite_fx') {
      if (temSprites) {
        const entry = SPRITES.get(f.sprite);
        if (entry && entry.ready) {
          const frame = Math.min(entry.spec.quadros - 1, Math.floor(f.t * (entry.spec.fps || 20)));
          SPRITES.drawFrame(ctx, f.sprite, frame, f.x, f.y);
        }
      }
    } else if (f.type === 'ring') {
      ctx.strokeStyle = `rgba(255,170,60,${a})`; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.stroke();
    } else if (f.type === 'feixe_colosso') {
      ctx.save();
      ctx.strokeStyle = `rgba(${f.cor},${a})`; ctx.lineWidth = 8 * a + 2;
      ctx.beginPath(); ctx.moveTo(f.x1, f.y1); ctx.lineTo(f.x2, f.y2); ctx.stroke();
      ctx.strokeStyle = `rgba(255,220,240,${a})`; ctx.lineWidth = 3 * a + 1;
      ctx.beginPath(); ctx.moveTo(f.x1, f.y1); ctx.lineTo(f.x2, f.y2); ctx.stroke();
      ctx.restore();
    } else if (f.type === 'p') {
      ctx.fillStyle = `rgba(${f.cor},${a})`; ctx.fillRect(f.x, f.y, 5, 5);
    } else if (f.type === 'smoke') {
      ctx.fillStyle = `rgba(150,150,150,${a * 0.6})`;
      ctx.beginPath(); ctx.arc(f.x, f.y, 6 + f.t * 18, 0, Math.PI * 2); ctx.fill();
    } else if (f.type === 'bolt') {
      ctx.strokeStyle = `rgba(160,220,255,${a})`; ctx.lineWidth = 3;
      zigzag(f.x, f.y + 30, f.x + 10, f.y - 40, 6, 14);
    } else {
      ctx.fillStyle = `rgba(${f.cor},${a})`; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(f.txt, f.x, f.y);
    }
  }
  drawVigilia(s);
  drawMare(s);
  drawHUD(s);
  if (s.mode === 'play') drawButtons(s);
  if (s.mode !== 'play' || s.paused) {
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    if (s.mode === 'start') {
      ctx.font = 'bold 32px sans-serif'; ctx.fillText('Rin e a Maré Sombria', W / 2, 84);
      ctx.font = '16px sans-serif'; ctx.fillStyle = '#e5d4f0'; ctx.fillText('Corra. A carta precisa chegar.', W / 2, 110);
      ctx.font = '16px sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText('Toque ou Espaço para correr', W / 2, 134);
      const L = [
        ['Pular', 'Espaço / ↑ / toque à esquerda'], ['Abaixar', '↓ / toque à direita'],
        ['Estrondo (35)', 'pule no ar, X ou botão'], ['Turbina (15)', 'C/Z rápido = dash'],
        ['Turbina forte (60)', 'segure C/Z 0,5 s; engasga 4 s'],
        ["Prancha d'Água (25)", 'D/N: desliza sobre buracos/espinhos'],
        ['Pausa', 'P / Esc']
      ];
      const R = [
        ['Cúpula do Instante (40)', 'V/Q: escudo e freia ao redor 4 s'], ['Oito Brasas (80)', 'B/F: invencível 5 s, mundo x2'],
        ['', 'depois 1% de vida até 3 orbes ou 20 s'], ['Passo-Relâmpago (45)', 'G/R: desvia sozinha por 4 s'],
        ['Vigília de Ferro (30)', 'H/T: revela por 6 s'], ['', 'e atravessa 1 obstáculo'],
        ['Som', 'M ou botão no canto']
      ];
      ctx.font = '14px sans-serif';
      const rows = Math.max(L.length, R.length);
      for (let i = 0; i < rows; i++) {
        const y = 166 + i * 28;
        if (L[i]) {
          ctx.textAlign = 'right'; ctx.fillStyle = '#ffd27a'; ctx.fillText(L[i][0], 205, y);
          ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.fillText(L[i][1], 217, y);
        }
        if (R[i]) {
          ctx.textAlign = 'right'; ctx.fillStyle = '#ffd27a'; ctx.fillText(R[i][0], 645, y);
          ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.fillText(R[i][1], 657, y);
        }
      }
    } else {
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText(s.paused ? 'Pausado' : 'A Maré te alcançou', W / 2, H / 2 - 24);
      ctx.font = '18px sans-serif';
      ctx.fillText(s.paused ? 'Toque ou Espaço para continuar' : 'Toque ou Espaço para correr de novo', W / 2, H / 2 + 14);
    }
  }
  drawMuteButton();
}
