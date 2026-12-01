import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ANDROID_DIR = path.resolve(__dirname, '..', 'android');
const tasks = process.argv.slice(2);

if (tasks.length === 0) {
  console.error('Uso: node scripts/gradle.mjs <tarefa-gradle> [args...]');
  process.exit(1);
}

const isWin = process.platform === 'win32';
const gradlew = path.join(ANDROID_DIR, isWin ? 'gradlew.bat' : 'gradlew');

if (!fs.existsSync(gradlew)) {
  console.error(`Wrapper do Gradle não encontrado em ${gradlew}.`);
  process.exit(1);
}

const result = spawnSync(gradlew, tasks, {
  cwd: ANDROID_DIR,
  stdio: 'inherit',
  shell: isWin
});

if (result.error) {
  console.error(result.error.message);
  process.exit(1);
}

process.exit(result.status ?? 1);
