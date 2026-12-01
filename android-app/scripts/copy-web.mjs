import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const APP_DIR = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(APP_DIR, '..');
const WEB_DIR = path.join(APP_DIR, 'www');

// Arquivos obrigatórios na raiz do jogo
const REQUIRED_FILES = [
  'index.html',
  'manifest.webmanifest',
  'icon.svg'
];

// Pastas obrigatórias na raiz do jogo
const REQUIRED_DIRS = [
  'js'
];

// Pastas opcionais copiadas automaticamente quando existirem na raiz do jogo
const OPTIONAL_DIRS = [
  'css',
  'assets',
  'data',
  'audio'
];

// No app Android todos os arquivos já estão empacotados localmente no APK.
// Este service worker mínimo evita erro no registro feito por js/main.js e
// garante que atualizações futuras do APK nunca fiquem presas em cache antigo.
const ANDROID_SW = `'use strict';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});
`;

fs.rmSync(WEB_DIR, { recursive: true, force: true });
fs.mkdirSync(WEB_DIR, { recursive: true });

const copied = [];

for (const file of REQUIRED_FILES) {
  const src = path.join(REPO_ROOT, file);
  if (!fs.existsSync(src)) {
    throw new Error(`Arquivo obrigatório não encontrado na raiz do jogo: ${file}`);
  }
  fs.copyFileSync(src, path.join(WEB_DIR, file));
  copied.push(file);
}

for (const dir of REQUIRED_DIRS) {
  const src = path.join(REPO_ROOT, dir);
  if (!fs.existsSync(src)) {
    throw new Error(`Pasta obrigatória não encontrada na raiz do jogo: ${dir}/`);
  }
  fs.cpSync(src, path.join(WEB_DIR, dir), { recursive: true });
  copied.push(`${dir}/`);
}

for (const dir of OPTIONAL_DIRS) {
  const src = path.join(REPO_ROOT, dir);
  if (fs.existsSync(src)) {
    fs.cpSync(src, path.join(WEB_DIR, dir), { recursive: true });
    copied.push(`${dir}/`);
  }
}

fs.writeFileSync(path.join(WEB_DIR, 'sw.js'), ANDROID_SW, 'utf8');
copied.push('sw.js (empacotamento local)');

console.log(`Arquivos web copiados para ${path.relative(REPO_ROOT, WEB_DIR)}: ${copied.join(', ')}`);
