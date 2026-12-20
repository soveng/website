import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nearestFour, stars } from '../src/fips-mesh-data.js';

function sorted(points, x, y) {
  return points.map(([sx, sy], i) => ({ i, distance: Math.hypot(sx - x, sy - y) }))
    .sort((a, b) => a.distance - b.distance).slice(0, 4);
}

function checkNearest(points, x, y) {
  const actual = nearestFour(points, x, y);
  assert.deepEqual(actual, sorted(points, x, y), `Nearest at ${x},${y}`);
}

test('mesh nearest four matches full sort at stars and seeded pointer positions', () => {
  for (const [x, y] of stars) checkNearest(stars, x, y);
  let seed = 42;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  }
  for (let i = 0; i < 10000; i++) {
    checkNearest(stars, random() * 2000 - 500, random() * 2000 - 500);
  }
});

test('mesh nearest four preserves input order for ties, including fourth place', () => {
  for (const points of [
    [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 0], [0, 0]],
    [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0]],
    [[5, 0], [4, 0], [3, 0], [2, 0], [1, 0], [1, 0]],
  ]) {
    checkNearest(points, 0, 0);
  }
});
