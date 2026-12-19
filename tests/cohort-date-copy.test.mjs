import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { upcomingCohorts, cohortDates } from '../scripts/upcoming-cohorts.js';
import { renderCohortList } from '../scripts/render-cohort-list.js';
import { mountainData, renderMountain } from '../scripts/render-mountain.js';
import { renderFaqAnswer } from '../scripts/generate-pages.js';

test('changed dates reach FAQ application copy and named cohorts regardless of order', () => {
  const cohorts = structuredClone(upcomingCohorts).reverse();
  const fips = cohorts.find(c => c.href === '/fips/');
  fips.startDate = '2028-09-02';
  fips.endDate = '2028-09-20';
  const spring = cohorts.find(c => c.number === 'SEC-10');
  spring.startDate = '2029-04-03';
  spring.endDate = '2029-04-09';
  const autumn = cohorts.find(c => c.number === 'SEC-12');
  autumn.startDate = '2030-09-02';
  autumn.endDate = '2030-09-08';
  const data = parse(readFileSync('content/faq.md', 'utf8').replace(/^---\n|\n---\s*$/g, ''));
  const answers = data.sections.flatMap(s => s.questions || []).map(q => renderFaqAnswer(q.answer, data, true, cohorts)).join('');
  assert.equal(answers.match(/Sep 2–20, 2028/g)?.length, 2);
  assert.match(answers, /April 3–9, 2029/);
  assert.match(renderCohortList(cohorts), /April 3–9, 2029/);
  const mountain = mountainData(cohorts);
  assert.equal(mountain.chapters[0].day, 'Mountain cohorts / 2029–2030');
  assert.match(mountain.description, /September 2–8, 2030/);
  assert.match(renderMountain(mountain), /April 3–9, 2029/);
});

test('cross-year dates retain both years, including metadata', () => {
  const cohort = { href: '/mountain/', startDate: '2028-12-29', endDate: '2029-01-04' };
  assert.equal(cohortDates(cohort), 'December 29, 2028 – January 4, 2029');
  assert.equal(mountainData([cohort]).description, 'Seven days in the mountains: December 29, 2028 – January 4, 2029. Dialogue, a 24-hour build, and Demo Day.');
});

test('price-only FAQ needs no cohort dates', () => {
  const data = { price_copy: { sec10Estimate: 'About {{estimatedCostEur}} euros.' } };
  assert.match(renderFaqAnswer('{{sec10Estimate}}', data, true, [{ number: 'SEC-10', estimatedCostEur: 700 }]), /700 euros/);
  assert.equal(renderFaqAnswer('{{sec10Estimate}}', data, true, []), '');
});
