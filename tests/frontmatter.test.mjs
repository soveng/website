import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseFrontmatter, readFrontmatter } from '../scripts/frontmatter.js';
import { readdirSync } from 'node:fs';

for (const newline of ['\n', '\r\n']) {
  test(`frontmatter preserves body and separators with ${JSON.stringify(newline)}`, () => {
    const body = `${newline}  indented${newline}${newline}---${newline}after${newline}---${newline}end`;
    const source = ['---', 'title: "Before --- after"', '---'].join(newline) + body;
    const result = parseFrontmatter(source, 'fixture.md');
    assert.equal(result.data.title, 'Before --- after');
    assert.equal(result.body, body);
  });
}

for (const source of ['title: missing', '---\ntitle: open', '---\ntitle: [\n---', '---\n- item\n---', '---\nnull\n---', '---\ntext\n---']) {
  test(`invalid frontmatter includes filename: ${JSON.stringify(source)}`, () => {
    assert.throws(() => parseFrontmatter(source, 'broken.md'), /broken\.md:/);
  });
}

test('closing fence at EOF permits empty body', () => {
  assert.deepEqual(parseFrontmatter('---\ntitle: Fine\n---', 'empty.md'), { data: { title: 'Fine' }, body: '' });
});

test('existing content metadata remains readable', () => {
  for (const dir of ['content', 'content/historical-pages', 'content/historical-blog']) {
    for (const file of readdirSync(dir).filter(file => file.endsWith('.md'))) {
      assert.ok(readFrontmatter(`${dir}/${file}`).data);
    }
  }
});
