'use strict';

// ===== CONSTANTES E BALANCEAMENTO =====
const W = 960;
const H = 400;
const GROUND = 340;
const GRAV = 2600;
const JUMP_V = -820;
const ECO_MAX = 100;
const HP_MAX = 100;
const SPAWN_X = W + 600; // obstáculos nascem fora da tela (a Vigília de Ferro os revela antes)
const STEP = 1 / 120;

const BAL = {
  dano: 34, invulDano: 1.0, regenVida: 2,
  ecoRegen: 2.5, ecoPassar: 4, ecoQuase: 8, ecoOrbe: 12,
  velIni: 360, velMax: 900, velAcel: 7,
  estrondoCusto: 35,
  turbinaCusto: 15, turbinaDash: 0.25, turbinaCd: 1.2, dashMult: 1.8,
  forteCusto: 60, forteCarga: 0.5, forteDur: 3, forteMult: 1.6, engasgo: 4,
  cupula_instanteCusto: 40, cupula_instanteDur: 4,
  cupula_instanteMult: 0.5, cupula_instantePertoMult: 0.35, cupula_instanteRaio: 340,
  cupula_instanteEntrada: 0.15, cupula_instanteSaida: 0.6,
  oito_brasasCusto: 80, oito_brasasDur: 5, oito_brasasMult: 2,
  destravaOrbes: 3, destravaTempo: 20, destravaVida: 35, // saída do 1%
  passo_relampagoCusto: 45, passo_relampagoDur: 4, passo_relampagoAntecipa: 0.13, passo_relampagoAbaixa: 0.3,
  vigilia_ferroCusto: 30, vigilia_ferroDur: 6,
  prancha_daguaCusto: 25, prancha_daguaDur: 3.5,
  // Colossos da Maré Sombria
  colossoDistIni: 800, colossoDistPasso: 1200,
  colossoAvisoDur: 2.2, colossoEntradaVel: 360, colossoSaidaVel: 340,
  colossoHp: 2, colossoInvulHit: 0.35,
  colossoTelegrafia: 1.0, colossoIntervaloAtk: 2.2,
  colossoJanelaRosa: 3.0, colossoOrbIntervalo: 2.2,
  colossoTimeout: 20, colossoDano: 34,
  colossoRecompensaPontos: 300, colossoRecompensaEco: 40, colossoRecompensaOrbes: 3
};
