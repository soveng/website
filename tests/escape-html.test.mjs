import assert from 'node:assert/strict';
import { test } from 'node:test';
import { escapeHtml, escapeHtmlOrEmpty } from '../scripts/escape-html.js';

test('HTML escaping preserves String coercion and escapes all five entities', () => {
  assert.equal(escapeHtml(null), 'null');
  assert.equal(escapeHtml(undefined), 'undefined');
  assert.equal(escapeHtml(0), '0');
  assert.equal(escapeHtml(false), 'false');
  assert.equal(escapeHtml(`&<>"'`), '&amp;&lt;&gt;&quot;&#39;');
  assert.equal(escapeHtml('&amp;&#39;'), '&amp;amp;&amp;#39;');
});

test('optional HTML values map only nullish values to empty strings', () => {
  assert.equal(escapeHtmlOrEmpty(null), '');
  assert.equal(escapeHtmlOrEmpty(undefined), '');
  for (const value of ['', 0, false, `&<>"'`, '&amp;']) {
    assert.equal(escapeHtmlOrEmpty(value), escapeHtml(value));
  }
});
