import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parseDocument, DomUtils as D } from 'htmlparser2';
import { parse } from 'yaml';
import { renderFaqAnswer } from '../scripts/generate-pages.js';
import { renderCohortList } from '../scripts/render-cohort-list.js';
import { upcomingCohorts } from '../scripts/upcoming-cohorts.js';
import { fips } from '../scripts/render-fips.js';
import * as applications from '../scripts/render-apply.js';

test('SEC-09 application links open safely in new tabs', () => {
  const url = 'https://sovereignengineering.typeform.com/sec-09-apply';
  for (const path of ['index.html', 'fips/index.html', 'faq/index.html', 'concept/index.html', 'projects/fips/index.html', 'sec-09-contest/index.html']) {
    const doc = parseDocument(readFileSync(`dist/${path}`, 'utf8'));
    const links = D.findAll(el => el.name === 'a' && el.attribs.href === url, doc.children);
    assert.ok(links.length, `${path}: missing application link`);
    for (const link of links) {
      assert.equal(link.attribs.target, '_blank', `${path}: application needs a new tab`);
      const rel = link.attribs.rel?.split(/\s+/) || [];
      assert.ok(rel.includes('noopener') && rel.includes('noreferrer'), `${path}: unsafe new tab`);
    }
    const mountainLinks = D.findAll(el => el.name === 'a' && el.attribs.href === '/mountain/', doc.children);
    assert.ok(mountainLinks.every(link => !link.attribs.target), `${path}: internal links should stay in this tab`);
  }
});

test('homepage places the shared CTA above upcoming cohorts', () => {
  const html = applications.renderApply();
  const open = parseDocument(html);
  assert.equal(D.findAll(el => el.attribs?.class === 'application-banner', open.children).length, 1);
  assert.ok(html.indexOf('class="application-banner"') < html.indexOf('class="upcoming-cohorts"'));
  const posters = D.findAll(el => el.name === 'img' && el.attribs.src === '/assets/images/men-wanted.png', open.children);
  assert.equal(posters.length, 1);
  assert.ok(posters[0].attribs.alt.includes('hazardous journey'));
  assert.ok(!applications.renderApply({ status: 'closed' }).includes('men-wanted.png'));
});

test('homepage and subpages offer one shared application CTA', () => {
  for (const path of ['index.html', 'faq/index.html', 'projects/fips/index.html', 'sec-09-contest/index.html', 'blog/index.html', 'podcast/index.html']) {
    const html = readFileSync(`dist/${path}`, 'utf8');
    const doc = parseDocument(html);
    const banners = D.findAll(el => el.attribs?.class === 'application-banner', doc.children);
    assert.equal(banners.length, 1, `${path}: expected one CTA`);
    assert.match(D.textContent(banners[0]), /SEC-09/);
    assert.match(D.textContent(banners[0]), /March 1–19, 2027/);
    assert.ok(html.indexOf('class="application-banner"') < html.indexOf('<footer'));
    const copy = D.findOne(el => el.attribs?.class === 'application-banner-copy', banners[0].children);
    assert.ok(copy && D.findOne(el => el.name === 'a' && el.attribs.class === 'apply-button', copy.children), `${path}: button belongs under cohort copy`);
    const button = D.findOne(el => el.name === 'a' && el.attribs.class === 'apply-button', copy.children);
    assert.equal(D.textContent(button.children[0]), 'Apply', `${path}: expected short button label`);
    assert.equal(D.findAll(el => el.name === 'img' && el.attribs.src === '/assets/images/men-wanted.png', banners[0].children).length, 1, `${path}: missing CTA clipping`);
  }
  for (const path of ['mountain/index.html', 'fips/index.html']) {
    assert.ok(!readFileSync(`dist/${path}`, 'utf8').includes('class="application-banner"'), `${path}: existing invitation should stay separate`);
  }
});

test('shared CTA disappears when applications close', () => {
  assert.equal(applications.renderApplicationBanner({ status: 'closed' }), '');
});

test('closed homepage disables application links and keeps cohort information links', () => {
  const html = applications.renderApply({ status: 'closed', applicationUrl: null });
  const doc = parseDocument(html);
  assert.equal(D.findAll(el => el.name === 'a' && el.attribs.href?.startsWith('https://sovereignengineering.typeform.com/'), doc.children).length, 0);
  assert.ok(D.findOne(el => el.name === 'a' && el.attribs.href === '/mountain/', doc.children));
  assert.equal(D.findAll(el => el.name === 'form' && 'data-cohort-signup' in el.attribs, doc.children).length, 1);
});

test('contest, FIPS, and concept pages keep application links in the shared CTA', () => {
  for (const path of ['sec-09-contest/index.html', 'projects/fips/index.html', 'concept/index.html']) {
    const doc = parseDocument(readFileSync(`dist/${path}`, 'utf8'));
    const links = D.findAll(el => el.name === 'a' && el.attribs.href === 'https://sovereignengineering.typeform.com/sec-09-apply', doc.children);
    assert.equal(links.length, 1, `${path}: duplicate application link`);
    assert.equal(links[0].attribs.class, 'apply-button');
  }
});

test('shared CTA rejects an application URL without matching cohort details', () => {
  assert.throws(() => applications.renderApplicationBanner({ status: 'open', applicationUrl: 'https://example.com/wrong-form' }), /matching cohort/);
});

const faq = parse(readFileSync('content/faq.md', 'utf8').replace(/^---\n|\n---\s*$/g, ''));
const answers = faq.sections.flatMap(section => section.questions || []).map(q => q.answer);

test('FAQ application links and wording follow FIPS availability', () => {
  for (const open of [true, false, true]) {
    const html = answers.map(answer => renderFaqAnswer(answer, faq, open)).join('');
    const doc = parseDocument(html);
    const links = D.findAll(el => el.name === 'a', doc.children);
    const apply = links.filter(el => el.attribs.href === fips.applicationUrl);
    assert.equal(apply.length, open ? 2 : 0);
    for (const link of apply) {
      assert.equal(link.attribs.target, '_blank');
      assert.deepEqual(link.attribs.rel.split(/\s+/).sort(), ['noopener', 'noreferrer']);
    }
    for (const href of ['/fips/', '/mountain/', '/#apply', '/mountain/#apply'])
      assert.ok(links.some(link => link.attribs.href === href));
    assert.ok(!html.includes('{{'));
    const text = D.textContent(doc);
    assert.equal(text.includes('are open.'), open);
    assert.equal(text.includes('are closed.'), !open);
  }
});

test('FAQ and cohort list use only the named cohort price', () => {
  const answer = answers.find(text => text.includes('{{sec10Estimate}}'));
  const spring = upcomingCohorts.find(cohort => cohort.number === 'SEC-10');
  const other = { number: 'SEC-12', estimatedCostEur: 9999 };
  for (const estimate of [2450, undefined, 0, -1, '2450', NaN]) {
    const cohort = { ...spring, estimatedCostEur: estimate };
    const html = renderFaqAnswer(answer, faq, true, [other, cohort]);
    const doc = parseDocument(html);
    const list = parseDocument(renderCohortList([cohort]));
    const cost = D.findOne(el => el.attribs.class === 'cohort-cost-link', list.children);
    assert.ok(!html.includes('{{'));
    assert.ok(D.findOne(el => el.name === 'a' && el.attribs.href === '/mountain/#apply', doc.children));
    assert.ok(D.findOne(el => el.name === 'a' && el.attribs.href === '/mountain/', list.children));
    if (estimate === 2450) {
      assert.ok(D.textContent(doc).includes('expect around €2,450 per person.'));
      assert.ok(cost);
      assert.equal(D.textContent(cost), '~€2,450 pp');
      assert.equal(cost.attribs.href, '/faq/#is-this-a-free-program');
      assert.equal(cost.attribs['aria-label'], 'Estimated cost: approximately 2,450 euros per person. Read the FAQ.');
    } else {
      assert.ok(D.textContent(doc).includes('cover the costs. We’ll confirm'));
      assert.ok(!cost);
    }
  }
  assert.ok(renderFaqAnswer(answer, faq, true, [other]).includes('cover the costs. We’ll confirm'));
});
