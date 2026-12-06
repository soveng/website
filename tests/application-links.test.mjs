import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parseDocument, DomUtils as D } from 'htmlparser2';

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
