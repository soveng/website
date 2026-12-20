import assert from 'node:assert/strict';
import { test } from 'node:test';
import { packetRouteChoices, packetRouteTip } from '../src/fips-packet-routes.js';

const branch = (y, arrival = .2, duration = .3) => ({ end: { y }, arrival, duration });

test('completed lower tips retain order and exclude every occupied destination', () => {
  const high = branch(.55);
  const left = branch(.6);
  const occupied = branch(.7);
  const right = branch(.8);
  const growing = branch(.9, .4, .2);
  const tips = [high, left, occupied, right, growing];
  const routes = [[occupied], [], [growing]];
  const choices = packetRouteChoices(tips, tips, routes, .5);
  assert.deepEqual(choices, [left, right]);
  for (const [randomValue, expected] of [[0, left], [.4999, left], [.5, right], [.9999, right]]) {
    assert.equal(packetRouteTip(choices, randomValue), expected);
  }
  assert.deepEqual(tips, [high, left, occupied, right, growing]);
  assert.deepEqual(routes, [[occupied], [], [growing]]);
});

test('fallback prefers completed tips, then completed branches', () => {
  const tip = branch(.4);
  const stem = branch(.2);
  const growing = branch(.8, .5, .1);
  assert.deepEqual(packetRouteChoices([tip, growing], [stem, tip, growing], [], .5), [tip]);
  assert.deepEqual(packetRouteChoices([growing], [stem, growing], [], .5), [stem]);
  assert.deepEqual(packetRouteChoices([tip], [stem, tip], [[tip]], .5), [stem]);
});

test('raised threshold rejects missing visible tips without branch fallback', () => {
  const tip = branch(.7);
  const stem = branch(.9);
  assert.equal(packetRouteChoices([tip], [tip, stem], [], .5, .7), null);
  assert.deepEqual(packetRouteChoices([tip], [tip, stem], [], .5, .699), [tip]);
});

test('empty choices preserve undefined tip for caller stem fallback', () => {
  const growing = branch(.8, .5, .1);
  const choices = packetRouteChoices([growing], [growing], [], .5);
  assert.deepEqual(choices, []);
  assert.equal(packetRouteTip(choices, 0), undefined);
  assert.equal(packetRouteTip(choices, .9999), undefined);
});
