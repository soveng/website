import assert from 'node:assert/strict';
import { test } from 'node:test';
import { json } from '../scripts/legacy-content.js';
import { generateContest } from '../scripts/render-contest.js';
import { upcomingCohorts } from '../scripts/upcoming-cohorts.js';

const current = json('sec-09-contest');
const cohort = upcomingCohorts.find(item => item.number === current.cohort);

function render({ closed = false, prizes = current.prizes, startDate, endDate } = {}) {
  let output;
  generateContest({
    contest: { ...current, closed, prizes },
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

test('closing SEC-09 keeps the brief and anchor but removes entry prompts', () => {
  const open = render();
  const closed = render({ closed: true });
  assert.match(open, /How to enter/);
  assert.match(open, /Submit by/);
  assert.doesNotMatch(open, /This contest has ended/);
  assert.match(closed, /This contest has ended[.]/);
  assert.doesNotMatch(closed, /How to enter|Submit by|Enter the contest|Post your t-shirt mockup/);
  assert.match(closed, /id="enter-contest"/);
  const brief = html => html.slice(html.indexOf('<section class="design-contest-bounty"'), html.indexOf('<section class="design-contest-submit"'));
  assert.match(brief(closed), /The brief/);
  assert.equal(brief(closed), brief(open));
});

test('closed contest social art omits the entry instructions on the poster', () => {
  let art;
  generateContest({
    contest: { ...current, closed: true },
    layout: (title, description, path, html, image) => { art = image; },
    write: () => {},
  });
  assert.equal(art, current.heroImage);
});
