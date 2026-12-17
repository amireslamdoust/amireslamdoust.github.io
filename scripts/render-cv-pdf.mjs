#!/usr/bin/env node
/**
 * Render the built /cv page to public/cv/amir-eslamdoust.pdf.
 *
 * The downloadable CV is a static file. Astro copies public/ to the site root,
 * and CV_PDF_PATH (/cv/amir-eslamdoust.pdf) links to it. Nothing generates a
 * PDF at request time.
 *
 *   pnpm cv:pdf
 *
 * That builds the site, prints /cv with Playwright Chromium (the same engine
 * that produced the previous file), and overwrites the static PDF.
 */
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = 4399;
const url = `http://127.0.0.1:${port}/cv`;
const outFile = path.join(root, 'public/cv/amir-eslamdoust.pdf');

const server = spawn(
  'pnpm',
  ['exec', 'astro', 'preview', '--ignore-lock', '--host', '127.0.0.1', '--port', String(port)],
  { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] },
);

let serverLog = '';
server.stdout?.on('data', (chunk) => {
  serverLog += chunk.toString();
});
server.stderr?.on('data', (chunk) => {
  serverLog += chunk.toString();
});

function stopServer() {
  if (server.exitCode === null) server.kill('SIGTERM');
}

async function waitForOk(target) {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) {
      throw new Error(`Preview exited early.\n${serverLog}`);
    }
    try {
      const response = await fetch(target);
      if (response.ok) return;
    } catch {
      // Preview is still booting.
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`Timed out waiting for ${target}\n${serverLog}`);
}

try {
  await waitForOk(url);
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto(url, { waitUntil: 'load' });
    await page.emulateMedia({ media: 'print' });
    await mkdir(path.dirname(outFile), { recursive: true });
    await page.pdf({
      path: outFile,
      format: 'A4',
      printBackground: false,
      margin: { top: '12mm', right: '12mm', bottom: '12mm', left: '12mm' },
    });
  } finally {
    await browser.close();
  }
} finally {
  stopServer();
}

console.log(`Wrote ${path.relative(root, outFile)}`);
