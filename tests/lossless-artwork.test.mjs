import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import sharp from 'sharp';

test('lossless artwork matches the original PNG dimensions and pixels', async () => {
  const decode = file => sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (const dir of ['src/assets', 'public/images', 'public/images/showcase', 'public/assets/images']) {
    for (const name of readdirSync(dir).filter(file => file.endsWith('-lossless.webp'))) {
      const webp = `${dir}/${name}`;
      const original = await decode(webp.replace(/-lossless\.webp$/, '.png'));
      const copy = await decode(webp);
      assert.equal(copy.info.width, original.info.width, webp);
      assert.equal(copy.info.height, original.info.height, webp);
      assert.ok(copy.data.equals(original.data), webp);
    }
  }
});
