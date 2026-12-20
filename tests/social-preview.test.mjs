import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { Resvg } from '@resvg/resvg-js';
import { createSocialPreviews } from '../scripts/social-preview.js';

test('social previews reuse intact PNGs and redraw damaged or changed cards', t => {
  const root = process.cwd();
  const dir = mkdtempSync(join(tmpdir(), 'social-preview-'));
  t.after(() => {
    process.chdir(root);
    rmSync(dir, { recursive: true, force: true });
  });
  cpSync('scripts/social-fonts', join(dir, 'scripts/social-fonts'), { recursive: true });
  process.chdir(dir);
  const render = t.mock.method(Resvg.prototype, 'render');
  function generate(title) {
    const files = new Map();
    const previews = createSocialPreviews((path, bytes) => files.set(path, bytes));
    previews.render(title, 'Description', '/example/');
    previews.stageManifest();
    for (const [path, bytes] of files) {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, bytes);
    }
    return [...files.keys()].find(path => path.endsWith('.png'));
  }

  const image = generate('Original');
  assert.equal(generate('Original'), image);
  assert.equal(render.mock.callCount(), 1);
  writeFileSync(image, 'damaged');
  assert.equal(generate('Original'), image);
  assert.equal(render.mock.callCount(), 2);
  assert.notEqual(generate('Changed'), image);
  assert.equal(render.mock.callCount(), 3);
});
