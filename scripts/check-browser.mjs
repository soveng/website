// Optional local smoke test. Serve only built files and keep third parties offline.
import assert from 'node:assert/strict';
import { resolve, sep } from 'node:path';
import { existsSync } from 'node:fs';

const { chromium, webkit } = await import(process.env.PLAYWRIGHT_PATH || 'playwright-core');
const root = resolve('dist');
const origin = 'https://website.test';
assert.ok(existsSync(resolve(root, 'index.html')), 'Run npm run build first');
const browser = process.argv.includes('--webkit')
  ? await webkit.launch()
  : await chromium.launch({ channel: 'chrome' });
const errors = [];
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
  });
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    const file = resolve(root, '.' + url.pathname, url.pathname.endsWith('/') ? 'index.html' : '');
    if (!file.startsWith(root + sep) || !existsSync(file)) return route.fulfill({ status: 404 });
    return route.fulfill({ path: file });
  });
  const go = path => page.goto(origin + path);
  const ready = () => page.waitForFunction(() =>
    document.querySelector('.ice-animated') && !document.body.style.overflow &&
    document.querySelector('.prologue').style.display === 'none');
  await go('/');
  await ready();
  await page.locator('#fips').evaluate(el => el.scrollIntoView({ behavior: 'instant', block: 'center' }));
  await page.waitForFunction(() => document.querySelector('#fips canvas').width > 300);
  await go('/fips/');
  const peer = page.locator('.fips-roaming g').first();
  await peer.waitFor();
  const initial = await peer.getAttribute('transform');
  await page.waitForFunction(value => document.querySelector('.fips-roaming g').getAttribute('transform') !== value, initial);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await peer.waitFor({ state: 'hidden' });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await peer.waitFor();
  const menu = page.locator('button.nav-more');
  await menu.press('Enter');
  await page.locator('dialog[open]').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('dialog').waitFor({ state: 'hidden' });
  assert.ok(await menu.evaluate(button => document.activeElement === button));

  await page.setViewportSize({ width: 844, height: 390 });
  await page.goBack();
  await ready();
  await page.waitForFunction(() => {
    const rect = document.querySelector('#fips').getBoundingClientRect();
    return rect.top < innerHeight / 2 && rect.bottom > innerHeight / 2;
  });

  // A short viewport at high zoom must expose both paragraphs in flow.
  await page.setViewportSize({ width: 320, height: 180 });
  await page.waitForFunction(() => {
    const chapters = document.querySelectorAll('.ice-stage .chapter');
    return chapters.length === 2 && [...chapters].every(chapter =>
      !chapter.inert && getComputedStyle(chapter).opacity === '1' &&
      chapter.querySelector('.chapter-body').getBoundingClientRect().bottom <= chapter.getBoundingClientRect().bottom);
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await ready();

  // Leave the homepage first. A hash-only navigation keeps the WebGL context.
  await go('/projects/fips/');
  await page.locator('.project-plant-art.is-ready').waitFor();
  const plant = page.locator('.project-plant-art canvas');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForFunction(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const still = await plant.evaluate(canvas => canvas.toDataURL());
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.waitForFunction(still =>
    document.querySelector('.project-plant-art canvas').toDataURL() !== still, still);
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind === 'webgl2' ? null : get.call(this, kind, ...args);
    };
  });
  await go('/#apply');
  await ready();
  await page.waitForFunction(() => {
    const rect = document.querySelector('#apply').getBoundingClientRect();
    return rect.top < innerHeight && rect.bottom > 0;
  });
  // Apply starts below the opening. Reverse scroll must allocate the fallback.
  await page.evaluate(() => scrollTo({ top: innerHeight * .7, behavior: 'instant' }));
  await page.waitForFunction(() => document.querySelector('.shard-canvas').width > 300);
  assert.ok(await page.locator('.shard-canvas').evaluate(el => !!el.getContext('2d')));
  assert.deepEqual(errors, []);
  console.log('Passed mesh motion, keyboard menu, rotated Back, short viewport, Canvas fallback and Apply.');
} finally {
  await browser.close();
}
