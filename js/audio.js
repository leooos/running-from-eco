'use strict';

// ===== ÁUDIO SINTETIZADO (WEBAUDIO PURO) E CONTROLE DE MUTE =====
var audio = (function () {
  const STORAGE_KEY = 'rin_muted';
  const MASTER_VOL = 0.7;
  const MUSIC_VOL = 0.24;
  const SFX_VOL = 0.65;
  const STEP_DUR = 60 / 136 / 4; // 136 BPM em semicolcheias (~0,1103 s)
  const LOOKAHEAD_S = 0.18;
  const SCHED_MS = 75;
  const THROTTLE_MS = 35;

  const SFX_NAMES = [
    'pulo', 'orbe', 'quase',
    'estrondo', 'turbina', 'turbina_forte', 'cupula_instante',
    'oito_brasas', 'passo_relampago', 'vigilia_ferro', 'prancha_dagua'
  ];
  const STINGER_NAMES = ['inicio', 'dano', 'game_over', 'destrave', 'engasgo'];

  // Progressão original em Ré menor / Dórico (4 compassos x 16 semicolcheias = 64 passos)
  const BASS_BARS = [73.42, 58.27, 65.41, 55.00]; // D2, Bb1, C2, A1
  const MELODY = [
    // Compasso 1 (Dm)
    587.33, 0, 698.46, 0, 880.00, 0, 698.46, 659.25, 587.33, 0, 523.25, 0, 440.00, 0, 523.25, 0,
    // Compasso 2 (Bb)
    466.16, 0, 587.33, 0, 698.46, 0, 587.33, 0, 698.46, 0, 880.00, 0, 783.99, 0, 698.46, 0,
    // Compasso 3 (C)
    523.25, 0, 659.25, 0, 783.99, 0, 659.25, 0, 783.99, 0, 1046.50, 0, 880.00, 0, 783.99, 0,
    // Compasso 4 (Am -> A)
    659.25, 0, 587.33, 0, 523.25, 0, 440.00, 0, 523.25, 0, 587.33, 0, 659.25, 0, 440.00, 0
  ];

  let ac = null;
  let masterGain = null;
  let musicGain = null;
  let sfxGain = null;
  let noiseBuf = null;

  let muted = loadMuted();
  let unlocked = false;
  let paused = false;
  let musicWanted = false;
  let musicPlaying = false;
  let pendingInicio = false;
  let schedTimer = null;
  let musicStep = 0;
  let nextNoteTime = 0;
  let unsupported = false;
  const lastPlayed = Object.create(null);

  function loadMuted() {
    try {
      return localStorage.getItem(STORAGE_KEY) === '1';
    } catch (err) {
      return false;
    }
  }

  function saveMuted(val) {
    try {
      localStorage.setItem(STORAGE_KEY, val ? '1' : '0');
    } catch (err) {}
  }

  function getAudioCtxCtor() {
    return window.AudioContext || window.webkitAudioContext || null;
  }

  function buildNoiseBuffer(ctx) {
    const len = Math.max(1, Math.floor(ctx.sampleRate * 0.5));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  function ensureContext() {
    if (ac) return ac;
    if (unsupported) return null;
    const Ctor = getAudioCtxCtor();
    if (!Ctor) {
      unsupported = true;
      return null;
    }
    try {
      ac = new Ctor();
      masterGain = ac.createGain();
      musicGain = ac.createGain();
      sfxGain = ac.createGain();
      masterGain.gain.value = (muted || paused) ? 0 : MASTER_VOL;
      musicGain.gain.value = MUSIC_VOL;
      sfxGain.gain.value = SFX_VOL;
      musicGain.connect(masterGain);
      sfxGain.connect(masterGain);
      masterGain.connect(ac.destination);
      noiseBuf = buildNoiseBuffer(ac);
      return ac;
    } catch (err) {
      ac = null;
      masterGain = null;
      musicGain = null;
      sfxGain = null;
      noiseBuf = null;
      return null;
    }
  }

  function applyMasterGain() {
    if (!ac || !masterGain) return;
    try {
      const target = (muted || paused) ? 0 : MASTER_VOL;
      const now = ac.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(masterGain.gain.value, now);
      masterGain.gain.linearRampToValueAtTime(target, now + 0.025);
    } catch (err) {}
  }

  function canPlay() {
    return Boolean(!muted && !paused && unlocked && ac && ac.state === 'running');
  }

  function isGamePlaying() {
    return typeof state !== 'undefined' && state && state.mode === 'play' && !state.paused;
  }

  function throttled(key) {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const prev = lastPlayed[key] || 0;
    if (now - prev < THROTTLE_MS) return true;
    lastPlayed[key] = now;
    return false;
  }

  // ===== PRIMITIVAS DE SÍNTESE =====
  function tone(dest, type, f0, f1, t0, dur, vol, linearFreq) {
    if (!ac || !dest || dur <= 0) return;
    try {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, f0), t0);
      if (f1 && f1 !== f0) {
        const endF = Math.max(20, f1);
        if (linearFreq) osc.frequency.linearRampToValueAtTime(endF, t0 + dur);
        else osc.frequency.exponentialRampToValueAtTime(endF, t0 + dur);
      }
      const peak = Math.max(0.0002, vol);
      const atk = Math.min(0.008, dur * 0.25);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(peak, t0 + atk);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(dest);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch (err) {}
  }

  function noise(dest, t0, dur, vol, filterType, f0, f1, q) {
    if (!ac || !dest || !noiseBuf || dur <= 0) return;
    try {
      const src = ac.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = dur > 0.45;
      const flt = ac.createBiquadFilter();
      flt.type = filterType || 'bandpass';
      flt.Q.setValueAtTime(q || 1.2, t0);
      flt.frequency.setValueAtTime(Math.max(40, f0 || 1000), t0);
      if (f1 && f1 !== f0) {
        flt.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t0 + dur);
      }
      const g = ac.createGain();
      const peak = Math.max(0.0002, vol);
      const atk = Math.min(0.008, dur * 0.2);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(peak, t0 + atk);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(flt);
      flt.connect(g);
      g.connect(dest);
      src.start(t0);
      src.stop(t0 + dur + 0.02);
    } catch (err) {}
  }

  // ===== MÚSICA DE FUNDO (LOOP PROCEDURAL) =====
  function scheduleMusicStep(step, t) {
    const bar = Math.floor(step / 16);
    const beatStep = step % 16;
    const bassFreq = BASS_BARS[bar];

    // Bumbo leve nos tempos fortes e síncope de corrida
    if (beatStep % 4 === 0 || beatStep === 10) {
      tone(musicGain, 'sine', 125, 42, t, 0.11, 0.48);
    }

    // Caixa / estalo suave nos tempos 2 e 4
    if (beatStep === 4 || beatStep === 12) {
      noise(musicGain, t, 0.075, 0.16, 'bandpass', 1900, 1200, 1.4);
      tone(musicGain, 'triangle', 195, 110, t, 0.05, 0.14);
    }

    // Chimbal leve nos contratempos
    if (step % 2 === 1) {
      noise(musicGain, t, 0.032, 0.07, 'highpass', 6200, 6200, 0.8);
    }

    // Baixo pulsante em colcheias
    if (step % 2 === 0) {
      const accent = beatStep % 4 === 0 ? 0.34 : 0.24;
      const mult = (beatStep === 6 || beatStep === 14) ? 2 : 1;
      tone(musicGain, 'triangle', bassFreq * mult, bassFreq * mult, t, STEP_DUR * 1.7, accent, true);
    }

    // Melodia espiritual com eco suave (reflexo atrasado)
    const note = MELODY[step];
    if (note > 0) {
      tone(musicGain, 'triangle', note, note, t, STEP_DUR * 1.85, 0.22, true);
      tone(musicGain, 'sine', note * 2, note * 2, t, STEP_DUR * 1.1, 0.055, true);
      // Nota de Eco atrasada
      tone(musicGain, 'sine', note, note, t + STEP_DUR * 1.5, STEP_DUR * 1.3, 0.07, true);
    }
  }

  function scheduleTick() {
    if (!canPlay() || !musicPlaying) {
      stopScheduler();
      return;
    }
    try {
      const now = ac.currentTime;
      if (nextNoteTime < now - 0.25) {
        nextNoteTime = now + 0.04;
      }
      while (nextNoteTime < now + LOOKAHEAD_S) {
        scheduleMusicStep(musicStep, nextNoteTime);
        nextNoteTime += STEP_DUR;
        musicStep = (musicStep + 1) % 64;
      }
    } catch (err) {
      stopScheduler();
    }
  }

  function stopScheduler() {
    if (schedTimer !== null) {
      clearInterval(schedTimer);
      schedTimer = null;
    }
    musicPlaying = false;
  }

  function startScheduler() {
    if (!canPlay() || !musicWanted || !isGamePlaying()) return;
    if (schedTimer !== null) return;
    musicPlaying = true;
    nextNoteTime = ac.currentTime + 0.04;
    scheduleTick();
    schedTimer = setInterval(scheduleTick, SCHED_MS);
  }

  function onContextRunning() {
    applyMasterGain();
    if (pendingInicio && canPlay() && isGamePlaying()) {
      pendingInicio = false;
      playStinger('inicio');
    }
    if (musicWanted && canPlay() && isGamePlaying()) {
      startScheduler();
    }
  }

  // ===== EFEITOS SONOROS (SFX) =====
  function playSfx(name) {
    if (!canPlay() || !sfxGain) return false;
    if (throttled('sfx:' + name)) return false;
    const t = ac.currentTime;

    switch (name) {
      case 'pulo':
        tone(sfxGain, 'triangle', 240, 580, t, 0.11, 0.34);
        tone(sfxGain, 'sine', 380, 740, t + 0.015, 0.075, 0.16);
        return true;

      case 'orbe':
        tone(sfxGain, 'sine', 880, 880, t, 0.11, 0.26, true);
        tone(sfxGain, 'sine', 1318.51, 1318.51, t + 0.055, 0.16, 0.28, true);
        tone(sfxGain, 'triangle', 1760, 1760, t + 0.08, 0.12, 0.1, true);
        return true;

      case 'quase':
        tone(sfxGain, 'sine', 659.25, 987.77, t, 0.12, 0.18);
        return true;

      case 'estrondo':
        tone(sfxGain, 'sine', 165, 34, t, 0.34, 0.62);
        tone(sfxGain, 'sawtooth', 120, 42, t, 0.16, 0.24);
        noise(sfxGain, t, 0.32, 0.52, 'lowpass', 1500, 140, 1.0);
        return true;

      case 'turbina':
        tone(sfxGain, 'sawtooth', 240, 880, t, 0.20, 0.24);
        noise(sfxGain, t, 0.22, 0.34, 'bandpass', 600, 2600, 1.6);
        return true;

      case 'turbina_forte':
        tone(sfxGain, 'sine', 110, 48, t, 0.22, 0.44);
        tone(sfxGain, 'sawtooth', 160, 960, t, 0.44, 0.26);
        tone(sfxGain, 'sawtooth', 240, 1440, t + 0.02, 0.42, 0.18);
        noise(sfxGain, t, 0.46, 0.42, 'bandpass', 360, 3200, 1.4);
        return true;

      case 'cupula_instante':
        tone(sfxGain, 'sine', 587.33, 554.37, t, 0.42, 0.26);
        tone(sfxGain, 'triangle', 880, 830.61, t + 0.02, 0.38, 0.20);
        tone(sfxGain, 'sine', 1318.51, 1244.51, t + 0.04, 0.36, 0.16);
        noise(sfxGain, t, 0.26, 0.14, 'highpass', 3200, 1800, 1.2);
        return true;

      case 'oito_brasas':
        tone(sfxGain, 'sawtooth', 146.83, 293.66, t, 0.50, 0.28);
        tone(sfxGain, 'sawtooth', 220, 440, t + 0.03, 0.48, 0.22);
        tone(sfxGain, 'sine', 130, 52, t, 0.28, 0.48);
        noise(sfxGain, t, 0.52, 0.44, 'bandpass', 320, 2200, 1.1);
        return true;

      case 'passo_relampago':
        tone(sfxGain, 'sawtooth', 720, 1480, t, 0.06, 0.22);
        tone(sfxGain, 'square', 1480, 980, t + 0.05, 0.06, 0.18);
        tone(sfxGain, 'sawtooth', 1040, 2200, t + 0.10, 0.10, 0.20);
        noise(sfxGain, t, 0.22, 0.30, 'highpass', 3600, 5400, 1.2);
        return true;

      case 'vigilia_ferro':
        tone(sfxGain, 'sine', 587.33, 587.33, t, 0.40, 0.28, true);
        tone(sfxGain, 'triangle', 1410, 1390, t, 0.34, 0.20);
        tone(sfxGain, 'sine', 2190, 2150, t + 0.015, 0.26, 0.12);
        return true;

      case 'prancha_dagua':
        noise(sfxGain, t, 0.36, 0.40, 'bandpass', 380, 1950, 1.8);
        tone(sfxGain, 'sine', 340, 680, t, 0.16, 0.22);
        tone(sfxGain, 'sine', 520, 940, t + 0.09, 0.18, 0.16);
        return true;

      default:
        return false;
    }
  }

  // ===== STINGERS (INÍCIO, DANO, GAME OVER, DESTRAVE, ENGASGO) =====
  function playStinger(name) {
    if (!canPlay() || !sfxGain) return false;
    if (throttled('stinger:' + name)) return false;
    const t = ac.currentTime;

    switch (name) {
      case 'inicio':
        tone(sfxGain, 'triangle', 293.66, 293.66, t, 0.14, 0.28, true);
        tone(sfxGain, 'triangle', 440.00, 440.00, t + 0.09, 0.16, 0.30, true);
        tone(sfxGain, 'triangle', 587.33, 587.33, t + 0.18, 0.28, 0.34, true);
        tone(sfxGain, 'sine', 880.00, 880.00, t + 0.20, 0.26, 0.16, true);
        return true;

      case 'dano':
        tone(sfxGain, 'triangle', 155, 48, t, 0.22, 0.52);
        tone(sfxGain, 'sawtooth', 230, 92, t, 0.24, 0.28);
        noise(sfxGain, t, 0.18, 0.38, 'lowpass', 1200, 220, 1.0);
        return true;

      case 'game_over':
        tone(sfxGain, 'triangle', 440.00, 440.00, t, 0.20, 0.30, true);
        tone(sfxGain, 'triangle', 349.23, 349.23, t + 0.18, 0.20, 0.30, true);
        tone(sfxGain, 'triangle', 329.63, 329.63, t + 0.36, 0.22, 0.28, true);
        tone(sfxGain, 'triangle', 293.66, 220.00, t + 0.56, 0.52, 0.32);
        tone(sfxGain, 'sawtooth', 146.83, 73.42, t + 0.45, 0.68, 0.18);
        return true;

      case 'destrave':
        tone(sfxGain, 'triangle', 349.23, 349.23, t, 0.11, 0.26, true);
        tone(sfxGain, 'triangle', 440.00, 440.00, t + 0.08, 0.12, 0.28, true);
        tone(sfxGain, 'triangle', 523.25, 523.25, t + 0.16, 0.14, 0.28, true);
        tone(sfxGain, 'sine', 698.46, 698.46, t + 0.24, 0.24, 0.30, true);
        return true;

      case 'engasgo':
        tone(sfxGain, 'square', 190, 110, t, 0.10, 0.18);
        tone(sfxGain, 'square', 150, 82, t + 0.12, 0.11, 0.18);
        tone(sfxGain, 'sawtooth', 112, 54, t + 0.25, 0.16, 0.20);
        noise(sfxGain, t + 0.05, 0.28, 0.16, 'lowpass', 800, 260, 1.0);
        return true;

      default:
        return false;
    }
  }

  // ===== CICLO DE VIDA, AUTOPLAY, PAUSA E MUTE =====
  function unlock() {
    unlocked = true;
    const ctx = ensureContext();
    if (!ctx) return false;
    if (paused) return false;
    if (ctx.state === 'suspended') {
      try {
        const res = ctx.resume();
        if (res && typeof res.then === 'function') {
          res.then(() => {
            if (ac && ac.state === 'running') onContextRunning();
          }).catch(() => {});
        }
      } catch (err) {}
      return false;
    }
    if (ctx.state === 'running') {
      onContextRunning();
      return true;
    }
    return false;
  }

  function startMusic() {
    musicWanted = true;
    musicStep = 0;
    if (canPlay() && isGamePlaying()) {
      startScheduler();
    }
  }

  function stopMusic() {
    musicWanted = false;
    pendingInicio = false;
    stopScheduler();
  }

  function onRunStart() {
    paused = false;
    musicWanted = true;
    musicStep = 0;
    stopScheduler();
    if (muted) return;
    if (canPlay()) {
      pendingInicio = false;
      playStinger('inicio');
      startScheduler();
    } else {
      pendingInicio = true;
    }
  }

  function pause() {
    paused = true;
    stopScheduler();
    applyMasterGain();
    if (ac && ac.state === 'running') {
      try {
        const res = ac.suspend();
        if (res && typeof res.catch === 'function') res.catch(() => {});
      } catch (err) {}
    }
  }

  function resume() {
    paused = false;
    if (muted) {
      applyMasterGain();
      return;
    }
    if (!ac) return;
    if (ac.state === 'suspended') {
      try {
        const res = ac.resume();
        if (res && typeof res.then === 'function') {
          res.then(() => {
            if (ac && ac.state === 'running') onContextRunning();
          }).catch(() => {});
        }
      } catch (err) {}
      return;
    }
    if (ac.state === 'running') {
      onContextRunning();
    }
  }

  function setMuted(val) {
    muted = Boolean(val);
    saveMuted(muted);
    if (muted) {
      pendingInicio = false;
      stopScheduler();
      applyMasterGain();
    } else {
      if (unlocked) {
        unlock();
      }
      applyMasterGain();
      if (musicWanted && canPlay() && isGamePlaying()) {
        startScheduler();
      }
    }
    return muted;
  }

  function toggleMute() {
    return setMuted(!muted);
  }

  function getContextState() {
    if (unsupported) return 'unsupported';
    if (!ac) return 'uninitialized';
    return ac.state || 'unknown';
  }

  return {
    STORAGE_KEY,
    SFX_NAMES,
    STINGER_NAMES,
    isMuted: () => muted,
    setMuted,
    toggleMute,
    unlock,
    isUnlocked: () => unlocked,
    getContextState,
    isMusicPlaying: () => musicPlaying,
    isPaused: () => paused,
    startMusic,
    stopMusic,
    onRunStart,
    pause,
    resume,
    playSfx,
    playStinger
  };
})();
