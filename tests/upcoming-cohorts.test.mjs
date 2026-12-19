import test from 'node:test';
import assert from 'node:assert/strict';
import { validateUpcomingCohorts, upcomingCohorts } from '../scripts/upcoming-cohorts.js';

const record = () => ({
  id: 'test', name: 'Test', number: 'SEC-01', durationWeeks: 1,
  startDate: '2024-02-29', endDate: '2024-02-29',
});

test('accepts current content, leap days, empty lists and optional fields', () => {
  assert.equal(validateUpcomingCohorts(upcomingCohorts), upcomingCohorts);
  assert.deepEqual(validateUpcomingCohorts([]), []);
  for (const extra of [{}, { estimatedCostEur: null }, { estimatedCostEur: 1 },
    { href: '/cohort/?view=next#apply' }, { href: 'https://example.com/' },
    { applicationUrl: 'https://example.com/apply' }]) {
    assert.doesNotThrow(() => validateUpcomingCohorts([{ ...record(), ...extra }]));
  }
});

test('rejects invalid roots and records with file and record context', () => {
  assert.throws(() => validateUpcomingCohorts({}), /content\/upcoming-cohorts.json: expected an array/);
  for (const value of [null, [], 'cohort']) {
    assert.throws(() => validateUpcomingCohorts([value]), /upcoming-cohorts.json record 1: expected an object/);
  }
});

test('rejects invalid fields with file, record and field context', () => {
  const invalid = {
    id: ['', '  ', null], name: ['', 1], number: ['', null],
    durationWeeks: [0, -1, 1.5, '1', null],
    startDate: ['2023-02-29', '1900-02-29', '2024-04-31', '2024-2-01', null],
    endDate: ['2024-02-28', '2024-13-01', 'invalid'],
    estimatedCostEur: [0, -1, Infinity, NaN, '1200'],
    href: ['relative/', '//example.com', '/\\example.com', 'http://example.com', null],
    applicationUrl: ['/apply', 'https://', 'https:///example.com', 'https://example.com/a b', 'http://example.com', null],
  };
  for (const [field, values] of Object.entries(invalid)) {
    for (const value of values) {
      assert.throws(() => validateUpcomingCohorts([{ ...record(), [field]: value }]),
        new RegExp(`upcoming-cohorts.json record 1 ${field}:`));
    }
  }
});

test('rejects duplicate ids and numbers', () => {
  for (const field of ['id', 'number']) {
    const second = { ...record(), id: 'other', number: 'SEC-02', [field]: record()[field] };
    assert.throws(() => validateUpcomingCohorts([record(), second]),
      new RegExp(`record 2 ${field}: duplicate`));
  }
});
