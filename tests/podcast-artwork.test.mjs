import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { artworkKey } from '../scripts/podcast-artwork.js';

test('responsive covers follow local artwork changes and repair damaged copies', async t => {
  const cwd = mkdtempSync(join(tmpdir(), 'podcast-artwork-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const script = fileURLToPath(new URL('../scripts/sync-podcast-artwork.mjs', import.meta.url));
  const sync = () => execFileSync(process.execPath, [script], { cwd, stdio: 'pipe' });
  const url = 'https://example.invalid/cover.png';
  const item = `<item><itunes:image href="${url}"/></item>`;
  mkdirSync(join(cwd, 'public/images/dialogue-covers'), { recursive: true });
  writeFileSync(join(cwd, 'public/dialogues.xml'), `<rss><channel>${item}${item}</channel></rss>`);
  const source = join(cwd, 'public/images/dialogue-covers', artworkKey(url) + '.png');
  const output = join(cwd, 'public/images/dialogue-responsive', artworkKey(url) + '-160.webp');
  const cover = background => sharp({ create: { width: 16, height: 16, channels: 3, background } }).png().toFile(source);

  await cover('red');
  sync();
  const original = readFileSync(output);
  utimesSync(output, 1, 1);
  sync();
  assert.equal(statSync(output).mtimeMs, 1000);
  writeFileSync(output, 'damaged');
  sync();
  assert.deepEqual(readFileSync(output), original);
  await cover('blue');
  sync();
  assert.notDeepEqual(readFileSync(output), original);
});
