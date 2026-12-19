import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { resolveApplications } from '../scripts/applications.js';
import { renderApply, renderApplicationBanner } from '../scripts/render-apply.js';

const url = 'https://example.com/apply';
const fips = { id: 'fips-2027', location: 'Madeira', applicationUrl: url };
const open = { status: 'open', applicationUrl: url };

test('application settings accept open, closed and another featured cohort', () => {
  for (const settings of [{ status: 'closed' }, { status: 'closed', applicationUrl: null }, open]) {
    const result = resolveApplications(settings, [fips, { id: 'other' }]);
    assert.equal(result.fips, fips);
    assert.equal(result.active, settings.status === 'open' ? fips : null);
  }
  const other = { id: 'other', location: 'Alps', applicationUrl: url };
  const result = resolveApplications(open, [{ ...fips, applicationUrl: undefined }, other]);
  assert.equal(result.active, other);
  assert.equal(renderApplicationBanner({ status: 'closed' }), '');
  assert.match(renderApply({ status: 'closed' }), /data-applications="closed"/);
});

test('application settings reject invalid fields with source context', () => {
  for (const settings of [null, {}, { status: 'unknown' }]) {
    assert.throws(() => resolveApplications(settings, [fips]), /applications.json status/);
  }
  for (const applicationUrl of [undefined, null, 'http://example.com', 'https://', 'https://example.com/wrong']) {
    assert.throws(() => resolveApplications({ status: 'open', applicationUrl }, [fips]), /applications.json applicationUrl/);
  }
  assert.throws(() => resolveApplications(open, [fips, { ...fips, id: 'other' }]), /exactly one matching cohort/);
  assert.throws(() => resolveApplications(open, []), /upcoming-cohorts.json id.*fips-2027/);
  for (const location of [undefined, '', '  ']) {
    assert.throws(() => resolveApplications({ status: 'closed' }, [{ ...fips, location }]), /upcoming-cohorts.json fips-2027 location/);
    assert.throws(() => resolveApplications(open, [{ ...fips, applicationUrl: undefined }, { id: 'other', location, applicationUrl: url }]), /upcoming-cohorts.json other location/);
  }
  assert.throws(() => renderApplicationBanner({ status: 'bad' }), /applications.json status/);
});

test('invalid application URL fails when renderers load', () => {
  const directory = mkdtempSync(join(tmpdir(), 'application-settings-'));
  try {
    mkdirSync(join(directory, 'content'));
    writeFileSync(join(directory, 'content/upcoming-cohorts.json'), readFileSync('content/upcoming-cohorts.json'));
    writeFileSync(join(directory, 'content/applications.json'), JSON.stringify({ status: 'open', applicationUrl: 'https://example.com/wrong' }));
    for (const renderer of ['render-apply.js', 'render-fips.js']) {
      const moduleUrl = new URL(`../scripts/${renderer}`, import.meta.url).href;
      const result = spawnSync(process.execPath, ['--input-type=module', '-e', `await import(${JSON.stringify(moduleUrl)})`], { cwd: directory, encoding: 'utf8' });
      assert.notEqual(result.status, 0);
      assert.match(result.stderr, /content\/applications.json applicationUrl: expected exactly one matching cohort/);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
