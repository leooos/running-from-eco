'use strict';

const fs = require('node:fs');
const { defineConfig, chromium } = require('@playwright/test');

const PORT = Number(process.env.PORT || 8000);
const BASE_URL = `http://localhost:${PORT}`;

function resolveLaunchOptions() {
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH) {
    return {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
    };
  }

  try {
    const bundled = chromium.executablePath();
    if (bundled && fs.existsSync(bundled)) {
      return {};
    }
  } catch (err) {
    // Segue para detecção do Chrome instalado no sistema
  }

  return { channel: 'chrome' };
}

const launch = resolveLaunchOptions();

module.exports = defineConfig({
  testDir: './tests',
  timeout: 30_000,
  expect: {
    timeout: 5_000
  },
  fullyParallel: true,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: BASE_URL,
    viewport: { width: 1280, height: 720 },
    headless: true,
    ...launch
  },
  webServer: {
    command: 'node tests/server.js',
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 15_000
  }
});
