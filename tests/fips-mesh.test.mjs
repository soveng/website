import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { stars, routes } from '../src/fips-mesh-data.js';

const source = readFileSync('src/fips-mesh.js', 'utf8')
  .replace("import { stars, routes } from './fips-mesh-data.js';", '');

function loadMesh(points = stars, paths = routes) {
  function element() {
    return {
      attributes: {},
      setAttribute(key, value) { this.attributes[key] = String(value); },
      append() {},
      addEventListener() {},
    };
  }
  const mesh = element();
  const sky = { ...element(), querySelector: () => mesh };
  return runInNewContext(`${source}\nlastTime = 0;\n({ closest, drift, mobiles });`, {
    stars: points,
    routes: paths,
    document: {
      querySelector: () => sky,
      createElementNS: element,
      addEventListener() {},
    },
    matchMedia: () => ({ addEventListener() {} }),
    IntersectionObserver: class { observe() {} },
    requestAnimationFrame() {},
  });
}

function sorted(points, x, y) {
  return points.map(([sx, sy], i) => ({ i, distance: Math.hypot(sx - x, sy - y) }))
    .sort((a, b) => a.distance - b.distance).slice(0, 4);
}

function checkNearest(closest, points, x, y) {
  const actual = Array.from(closest(x, y), ({ i, distance }) => ({ i, distance }));
  assert.deepEqual(actual, sorted(points, x, y), `Nearest at ${x},${y}`);
}

test('mesh nearest four matches full sort at stars and seeded pointer positions', () => {
  const { closest } = loadMesh();
  for (const [x, y] of stars) checkNearest(closest, stars, x, y);
  let seed = 42;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  }
  for (let i = 0; i < 10000; i++) {
    checkNearest(closest, stars, random() * 2000 - 500, random() * 2000 - 500);
  }
});

test('mesh nearest four preserves input order for ties, including fourth place', () => {
  for (const points of [
    [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 0], [0, 0]],
    [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0]],
    [[5, 0], [4, 0], [3, 0], [2, 0], [1, 0], [1, 0]],
  ]) {
    checkNearest(loadMesh(points, []).closest, points, 0, 0);
  }
});

test('mesh drift keeps exact link endpoints and fourth-neighbour fade', () => {
  const { drift, mobiles } = loadMesh();
  let elapsed = 0, lastTime = 0;
  for (let now = 40; now <= 120000; now += 40) {
    drift(now);
    elapsed += Math.min(now - lastTime, 100) / 1000;
    lastTime = now;
    for (let i = 0; i < 6; i++) {
      const phase = i * Math.PI / 3;
      const angle = phase + elapsed * .16 + .22 * Math.sin(elapsed * .37 + phase);
      const radius = 332 + 83 * Math.sin(elapsed * .58 + i * 2.4);
      const x = 513 + radius * Math.cos(angle);
      const y = 428 + radius * Math.sin(angle);
      const nearby = sorted(stars, x, y);
      assert.equal(mobiles[i].group.attributes.transform, `translate(${x} ${y})`);
      for (let k = 0; k < 3; k++) {
        const { i: index, distance } = nearby[k];
        assert.deepEqual(mobiles[i].lines[k].attributes, {
          x2: String(stars[index][0] - x),
          y2: String(stars[index][1] - y),
          opacity: String(Math.min(.85, (nearby[3].distance - distance) / 42)),
        });
      }
    }
  }
});
