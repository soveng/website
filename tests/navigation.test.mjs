import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

test('navigation switches to dark ink over the CTA and restores after leaving', () => {
  const classes = new Set();
  const handlers = {};
  let bannerBounds = { top: -20, bottom: 300 };
  let navHeight = 72;
  const nav = {
    getBoundingClientRect: () => ({ top: 0, height: navHeight }),
    classList: { toggle: (name, enabled) => enabled ? classes.add(name) : classes.delete(name) },
  };
  const banner = { getBoundingClientRect: () => bannerBounds };
  runInNewContext(readFileSync('src/navigation.js', 'utf8'), {
    document: { querySelector: selector => ({ '.nav': nav, '.application-banner': banner })[selector] || null },
    window: { addEventListener: (event, handler) => { handlers[event] = handler; } },
  });
  assert.ok(classes.has('over-application'), 'Direct CTA links need dark navigation immediately');
  bannerBounds = { top: 100, bottom: 400 };
  handlers.scroll();
  assert.ok(!classes.has('over-application'), 'Navigation should restore before the CTA');
  bannerBounds = { top: 60, bottom: 400 };
  handlers.scroll();
  assert.ok(classes.has('over-application'), 'Dark navigation must start when the CTA first touches the header');
  bannerBounds = { top: -300, bottom: 20 };
  handlers.scroll();
  assert.ok(classes.has('over-application'), 'Dark navigation must remain while any CTA overlaps the header');
  bannerBounds = { top: 80, bottom: 400 };
  handlers.scroll();
  assert.ok(!classes.has('over-application'));
  navHeight = 100;
  handlers.resize();
  assert.ok(classes.has('over-application'), 'Overlap should follow the navigation height');
  bannerBounds = { top: -400, bottom: 0 };
  handlers.scroll();
  assert.ok(!classes.has('over-application'), 'Navigation should restore after the CTA');
});
