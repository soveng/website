import assert from 'node:assert/strict';
import { test } from 'node:test';
import { renderSitemapLinks } from '../scripts/render-footer.js';

test('cohort navigation follows schedule order, destinations, labels and duration', () => {
  const html = renderSitemapLinks([
    { name: 'New & next', href: '/next/?a=1&b="two"', durationWeeks: 1 },
    { name: 'Long name', navigationLabel: '<Short>', durationWeeks: 3 },
  ]);
  assert.equal(html.match(/<div><h2>Cohorts<\/h2>(.*?)<\/div>/)[1],
    '<a href="/next/?a=1&amp;b=&quot;two&quot;">New &amp; next / 1wk</a><a href="/#apply">&lt;Short&gt; / 3wks</a>');
});
