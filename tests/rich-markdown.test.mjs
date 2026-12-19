import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { imageSize } from 'image-size';
import { richMarkdown } from '../scripts/legacy-content.js';

test('local image dimensions survive Markdown sanitization', () => {
  const src = '/assets/images/friday-demo-day.png';
  const { width, height } = imageSize(readFileSync(`public${src}`));
  const html = richMarkdown(`![Demo & artwork](${src})`);
  assert.equal(html, `<p><img src="${src}" alt="Demo &amp; artwork" width="${width}" height="${height}" loading="lazy" decoding="async" /></p>\n`);
});

test('remote images retain their existing output', () => {
  assert.equal(
    richMarkdown('![Remote](https://example.com/image.png)'),
    '<p><img src="https://example.com/image.png" alt="Remote" loading="lazy" decoding="async" /></p>\n',
  );
});
