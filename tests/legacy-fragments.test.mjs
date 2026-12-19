import assert from 'node:assert/strict';
import { test } from 'node:test';
import { preserveLegacyFragments } from '../scripts/legacy-fragments.js';

test('legacy anchors preserve literal replacement tokens in target attributes', () => {
  const tokens = "$& $` $' $$";
  const target = `<main data-example="${tokens}" id="content">`;
  const html = `<body>${target}</main><footer id="footer"></footer></body>`;
  const result = preserveLegacyFragments(html, '/example/');

  assert.ok(result.includes(`${target}<span id="main-content" class="legacy-anchor" aria-hidden="true"></span>`));
  assert.equal(result.split(tokens).length - 1, 1);
  assert.ok(result.includes('<span id="contact" class="legacy-anchor" aria-hidden="true"></span>'));
  assert.ok(result.includes('<span id="apply" class="legacy-anchor" aria-hidden="true"></span>'));
  assert.ok(result.endsWith('<script type="module" src="/src/legacy-links.js"></script></body>'));
  const config = result.match(/id="legacy-fragment-map">(.*?)<\/script>/)[1];
  assert.deepEqual(JSON.parse(config), {
    'main-content': 'content', contact: 'footer', apply: '/#apply',
  });
});
