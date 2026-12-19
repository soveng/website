import assert from 'node:assert/strict';
import { test } from 'node:test';
import { json } from '../scripts/legacy-content.js';
import { generateContest } from '../scripts/render-contest.js';
import { upcomingCohorts } from '../scripts/upcoming-cohorts.js';

const current = json('sec-09-contest');
const cohort = upcomingCohorts.find(item => item.number === current.cohort);

function render({ prizes = current.prizes, startDate, endDate } = {}) {
  let output;
  generateContest({
    contest: { ...current, prizes, heroImage: null },
    cohorts: [startDate ? { ...cohort, startDate, endDate } : cohort],
    layout: (title, description, path, html) => html,
    write: (path, html) => { output = html; },
  });
  return output;
}

test('SEC-09 renders its own prize amounts and total', () => {
  const html = render({ prizes: [['1st', '2,000'], ['2nd', '500']] });
  assert.match(html, /<strong>2,000<\/strong>/);
  assert.match(html, /<strong>500<\/strong>/);
  assert.match(html, /2,500 sats in total/);
});

for (const [startDate, endDate, start, end] of [
  ['2027-01-10', '2027-01-31', 'January 10', '31, 2027'],
  ['2027-01-10', '2027-02-01', 'January 10', 'February 1, 2027'],
  ['2027-12-20', '2028-01-10', 'December 20, 2027', 'January 10, 2028'],
  ['2027-01-10', '2028-01-20', 'January 10, 2027', 'January 20, 2028'],
]) {
  test(`SEC-09 renders range ${startDate} to ${endDate}`, () => {
    const html = render({ startDate, endDate });
    assert.ok(html.includes(`<time datetime="${startDate}">${start}</time> - <time datetime="${endDate}">${end}</time>`));
  });
}
