// Renders the app icon artwork (scripts/bake/icon-entry.js) to a transparent PNG.
// Usage: node scripts/bake/bake-icon.mjs <out.png> [size]
// scripts/bake/make-icons.py then builds the icon, Android icons, splash and favicon from it.
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { build } from 'esbuild';
import puppeteer from 'puppeteer-core';

const root = resolve(import.meta.dirname, '../..');
const [outPng = join(tmpdir(), 'icon-art.png'), size = '1024'] = process.argv.slice(2);
const dir = join(tmpdir(), 'bg-icon');
mkdirSync(dir, { recursive: true });
await build({ entryPoints: [join(root, 'scripts/bake/icon-entry.js')], bundle: true, format: 'esm', outfile: join(dir, 'bundle.js'), logLevel: 'warning' });
writeFileSync(join(dir, 'index.html'), '<!doctype html><html><body><script type="module" src="bundle.js"></script></body></html>');
const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.error('[page]', e.message));
await page.goto(`file://${join(dir, 'index.html')}?size=${size}`);
await page.waitForFunction('window.__READY', { timeout: 60000 });
const url = await page.evaluate(() => document.querySelector('canvas').toDataURL('image/png'));
writeFileSync(outPng, Buffer.from(url.split(',')[1], 'base64'));
await browser.close();
console.log('->', outPng);
