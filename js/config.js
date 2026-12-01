'use strict';

// ===== CONSTANTES E BALANCEAMENTO =====
const W = 960;
const H = 400;
const GROUND = 340;
const GRAV = 2600;
const JUMP_V = -820;
const ECO_MAX = 100;
const HP_MAX = 100;
const SPAWN_X = W + 600; // obstáculos nascem fora da tela (a Visão os revela antes)
const STEP = 1 / 120;

const BAL = {
  dano: 34, invulDano: 1.0, regenVida: 2,
  ecoRegen: 2.5, ecoPassar: 4, ecoQuase: 8, ecoOrbe: 12,
  velIni: 360, velMax: 900, velAcel: 7,
  explosaoCusto: 35,
  motorCusto: 15, motorDash: 0.25, motorCd: 1.2, dashMult: 1.8,
  forteCusto: 60, forteCarga: 0.5, forteDur: 3, forteMult: 1.6, engasgo: 4,
  infinitoCusto: 40, infinitoDur: 4,
  furiaCusto: 80, furiaDur: 5, furiaMult: 2,                  // "Oito Portões"
  destravaOrbes: 3, destravaTempo: 20, destravaVida: 35,      // saída do 1%
  raioCusto: 45, raioDur: 4, raioAntecipa: 0.13, raioAbaixa: 0.3, // "Godspeed"
  visaoCusto: 30, visaoDur: 6,                                // "Haki"
  prancha_daguaCusto: 25, prancha_daguaDur: 3.5               // Dash d'água
};
