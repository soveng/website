import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parseDocument, DomUtils as D } from 'htmlparser2';
import * as applications from '../scripts/render-apply.js';

test('SEC-09 application links open safely in new tabs', () => {
  const url = 'https://sovereignengineering.typeform.com/sec-09-apply';
  for (const path of ['index.html', 'faq/index.html', 'concept/index.html', 'projects/fips/index.html', 'sec-09-contest/index.html']) {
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

test('recruitment clipping appears only in the open homepage invitation', () => {
  const open = parseDocument(applications.renderApply());
  const posters = D.findAll(el => el.name === 'img' && el.attribs.src === '/assets/images/men-wanted.png', open.children);
  assert.equal(posters.length, 1);
  assert.ok(posters[0].attribs.alt.includes('hazardous journey'));
  assert.ok(!applications.renderApply({ status: 'closed' }).includes('men-wanted.png'));
});

test('subpages offer one active application CTA before the footer', () => {
  for (const path of ['faq/index.html', 'projects/fips/index.html', 'sec-09-contest/index.html', 'blog/index.html', 'podcast/index.html']) {
    const html = readFileSync(`dist/${path}`, 'utf8');
    const doc = parseDocument(html);
    const banners = D.findAll(el => el.attribs?.class === 'application-banner', doc.children);
    assert.equal(banners.length, 1, `${path}: expected one CTA`);
    assert.match(D.textContent(banners[0]), /SEC-09/);
    assert.match(D.textContent(banners[0]), /March 1–19, 2027/);
    assert.ok(html.indexOf('class="application-banner"') < html.indexOf('<footer'));
    const copy = D.findOne(el => el.attribs?.class === 'application-banner-copy', banners[0].children);
    assert.ok(copy && D.findOne(el => el.name === 'a' && el.attribs.class === 'apply-button', copy.children), `${path}: button belongs under cohort copy`);
    assert.equal(D.findAll(el => el.name === 'img' && el.attribs.src === '/assets/images/men-wanted.png', banners[0].children).length, 1, `${path}: missing CTA clipping`);
  }
  for (const path of ['index.html', 'mountain/index.html']) {
    assert.ok(!readFileSync(`dist/${path}`, 'utf8').includes('class="application-banner"'), `${path}: existing invitation should stay separate`);
  }
});

test('shared CTA disappears when applications close', () => {
  assert.equal(applications.renderApplicationBanner({ status: 'closed' }), '');
});

test('shared CTA rejects an application URL without matching cohort details', () => {
  assert.throws(() => applications.renderApplicationBanner({ status: 'open', applicationUrl: 'https://example.com/wrong-form' }), /matching cohort/);
});
