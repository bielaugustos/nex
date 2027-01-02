/**
 * Smoke real de navegador para NX-01 / NX-04 / ST-05.
 * Pré-requisitos: npm ci, npm run build; Playwright externo ao projeto.
 * NEXO_PLAYWRIGHT_MODULE: caminho absoluto do playwright-core (opcional).
 * NEXO_CHROMIUM_EXECUTABLE: executável Chromium (opcional; caso contrário, usa o navegador do Playwright).
 * Não usa credenciais, rede externa, perfil pessoal ou dependências de runtime adicionais.
 */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { resolve, relative, extname, isAbsolute } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const dist = fileURLToPath(new URL('../../dist/', import.meta.url));
assert(existsSync(resolve(dist, 'index.html')), 'Execute npm run build antes do smoke.');
const source = process.env.NEXO_PLAYWRIGHT_MODULE;
if (source) assert(isAbsolute(source), 'NEXO_PLAYWRIGHT_MODULE deve ser absoluto.');
const { chromium } = await import(source ? pathToFileURL(source).href : 'playwright-core');
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' };
const server = createServer((req, res) => {
  let path;
  try { path = resolve(dist, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname)); }
  catch { res.writeHead(400).end(); return; }
  const rel = relative(dist, path);
  if (rel.startsWith('..') || isAbsolute(rel)) { res.writeHead(403).end(); return; }
  if (existsSync(path) && statSync(path).isDirectory()) path = resolve(path, 'index.html');
  if (!existsSync(path)) { res.writeHead(404).end(); return; }
  res.setHeader('Content-Type', types[extname(path)] || 'application/octet-stream');
  createReadStream(path).pipe(res);
});
await new Promise((done, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', done);
});
const origin = `http://127.0.0.1:${server.address().port}`;
let browser;
try {
  browser = await chromium.launch({
    headless: true,
    ...(process.env.NEXO_CHROMIUM_EXECUTABLE ? { executablePath: process.env.NEXO_CHROMIUM_EXECUTABLE } : {}),
    args: ['--disable-dev-shm-usage'],
  });
  for (const { presentation, width, height } of [
    { presentation: 'modal', width: 390, height: 844 },
    { presentation: 'drawer', width: 375, height: 620 },
  ]) {
    const ctx = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, serviceWorkers: 'allow' });
    try {
      // Bloqueia qualquer requisição externa iniciada pela página. Use um build sem variáveis de produção.
      await ctx.route('**/*', route => {
        const url = new URL(route.request().url());
        return url.origin === origin ? route.continue() : route.abort();
      });
      await ctx.addInitScript(({ presentation }) => {
        if (localStorage.getItem('studio-seeded')) return;
        const book = { id: 'synthetic-book', title: 'Livro sintético NEXO', author: 'Teste', status: 'reading', totalPages: 100, currentPage: 10, progress: 10, coverColor: '#ff7015' };
        const sessions = Array.from({ length: 25 }, (_, i) => ({
          id: `synthetic-note-${i}`, title: `Sessão sintética ${i}`, bookTitle: book.title,
          note: `Reflexão sintética ${i} — ${'Texto de teste. '.repeat(15)}`, timestamp: Date.now() - i * 100000, rating: 4,
        }));
        const seed = {
          'nexo_books-library': [book], 'nexo_sessions': sessions,
          'nexo_nexo-focus-onboarding-v1': { status: 'skipped' },
          'nexo-focus-onboarding-v1': { status: 'skipped' },
          'nexo_focus-daily-goal-confirmed': true, 'nexo_new-focus-presentation': presentation,
        };
        for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, JSON.stringify(v));
        localStorage.setItem('studio-seeded', '1');
      }, { presentation });
      const page = await ctx.newPage(); const errors = [];
      page.on('pageerror', error => errors.push(String(error)));
      const openNotes = async () => {
        await page.getByRole('button', { name: /hoje.*tarefas do dia/i }).click({ timeout: 10000 });
        await page.getByRole('button', { name: 'Abrir leituras' }).click({ timeout: 10000 });
        await page.getByRole('button', { name: 'Abrir notas de Livro sintético NEXO' }).click({ timeout: 10000 });
        const panel = page.getByRole('region', { name: 'Notas da leitura' });
        await panel.waitFor();
        assert.equal(await panel.locator('article').count(), 25);
        return panel;
      };
      await page.goto(origin, { waitUntil: 'domcontentloaded' });
      const panel = await openNotes();
      const original = await page.evaluate(() => localStorage.getItem('nexo_sessions'));
      const list = panel.locator('[class*="notesList"]');
      await list.waitFor();
      await page.waitForTimeout(200); // Aguarda a animação do modal.
      const before = await list.evaluate(element => ({ top: element.scrollTop, height: element.clientHeight, scrollHeight: element.scrollHeight, overflow: getComputedStyle(element).overflowY, bodyY: scrollY }));
      assert(before.scrollHeight > before.height && before.overflow === 'auto', 'A lista precisa ter rolagem própria.');
      const cdp = await ctx.newCDPSession(page);
      const bounds = await list.boundingBox();
      assert(bounds);
      const x = Math.round(bounds.x + bounds.width / 2);
      const startY = Math.round(Math.min(bounds.y + bounds.height - 25, height - 15));
      const endY = Math.round(bounds.y + 25);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: startY }] });
      for (let i = 1; i <= 12; i += 1) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: Math.round(startY + (endY - startY) * i / 12) }] });
        await page.waitForTimeout(15);
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await cdp.detach();
      await page.waitForTimeout(300);
      const touch = await list.evaluate(element => ({ top: element.scrollTop, bodyY: scrollY }));
      assert(touch.top > before.top, 'O gesto touch deve rolar a lista.');
      assert.equal(touch.bodyY, before.bodyY, 'O gesto não deve mover o documento.');
      await list.evaluate(element => { element.scrollTop = element.scrollHeight; });
      const end = await list.evaluate(element => ({
        top: element.scrollTop, height: element.clientHeight, scrollHeight: element.scrollHeight,
        lastBottom: element.lastElementChild.getBoundingClientRect().bottom,
        bottom: element.getBoundingClientRect().bottom, viewport: innerHeight,
      }));
      assert(end.top + end.height >= end.scrollHeight - 2, 'A última nota deve ser atingível.');
      assert(end.lastBottom <= end.bottom + 3 && end.bottom <= end.viewport + 3, 'A última nota não deve ser cortada.');
      await page.getByRole('button', { name: 'Minimizar notas da leitura' }).click();
      assert.equal(await panel.locator('article').count(), 0);
      await page.getByRole('button', { name: 'Expandir notas da leitura' }).click();
      assert.equal(await panel.locator('article').count(), 25);
      await page.getByRole('button', { name: 'Fechar leituras' }).click();
      await page.getByRole('button', { name: 'Abrir leituras' }).click();
      // Fechar/reabrir preserva a biblioteca; painel pode manter sua seleção.
      if (!await panel.isVisible()) await page.getByRole('button', { name: 'Abrir notas de Livro sintético NEXO' }).click();
      assert.equal(await panel.locator('article').count(), 25);
      console.log(`${presentation} ${width}×${height}: scroll, gesto touch (${touch.top}px), minimizar, expandir e reabrir OK`);
      await page.waitForFunction(async () => !!(await navigator.serviceWorker.getRegistration())?.active, undefined, { timeout: 15000 });
      const sw = await page.evaluate(async () => ({ caches: await caches.keys(), state: (await navigator.serviceWorker.ready).active?.state }));
      assert.equal(sw.state, 'activated');
      assert(sw.caches.some(key => key.includes('precache')));
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => !!navigator.serviceWorker.controller, undefined, { timeout: 10000 });
      await ctx.setOffline(true);
      await page.reload({ waitUntil: 'domcontentloaded' });
      await openNotes();
      assert.equal(await page.evaluate(() => localStorage.getItem('nexo_sessions')), original, 'A recarga não deve alterar as notas sintéticas.');
      assert.deepEqual(errors, [], 'Não deve haver erros JavaScript.');
      console.log(`${presentation} ${width}×${height}: recarga offline, serviço ativo e 25 notas preservadas OK`);
    } finally { await ctx.close(); }
  }
} finally {
  await browser?.close();
  await new Promise(done => server.close(done));
}
