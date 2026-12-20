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

test('article headings keep their fragment links below the page title', () => {
  const html = richMarkdown('# Notes\n\n# Notes\n\n## Details');
  assert.equal(html, '<h2 class="article-heading" id="notes">Notes</h2><h2 class="article-heading" id="notes-1">Notes</h2><h2 id="details">Details</h2>');
});
