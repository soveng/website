import assert from 'node:assert/strict';
import test from 'node:test';
import { literalRedirects } from '../scripts/legacy-redirects.js';

const rule = (source, extra = {}) => ({ source, destination: '/new/?q=1#part', permanent: true, ...extra });
const lookup = (...redirects) => literalRedirects({ redirects });

test('literal redirects preserve destinations and normalize lookup keys', () => {
  assert.equal(lookup(rule('/old/'))['/old'], '/new/?q=1#part');
  assert.equal(lookup(rule('/old.html'))['/old.html'], '/new/?q=1#part');
});

test('conditional and expression rules stay outside local lookup', () => {
  for (const extra of [{ has: [] }, { missing: [] }]) {
    assert.equal(Object.keys(lookup(rule('/old/', extra))).length, 0);
  }
  for (const source of ['/:path*', '/wild*', '/(old)/', '/:name/']) {
    assert.equal(Object.keys(lookup(rule(source))).length, 0);
  }
});

test('invalid literal rules fail before use', () => {
  for (const source of ['/old', '/old.html/']) assert.throws(() => lookup(rule(source)), /trailing slash/);
  for (const permanent of [false, undefined]) assert.throws(() => lookup(rule('/old/', { permanent })), /permanent/);
  assert.throws(() => lookup(rule('/old/', { destination: '' })), /destination/);
  assert.throws(() => lookup(rule('/old/'), rule('/old/')), /Duplicate/);
});
