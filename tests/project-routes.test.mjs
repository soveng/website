import test from 'node:test';
import assert from 'node:assert/strict';
import { projectSlug, validateProjectData, readProjectData, generateProjects } from '../scripts/generate-projects.js';

const project = (name = 'Example', cohort = 'SEC-01') => ({ name, cohort });
const story = (slug = 'example') => ({ name: 'Story', slug, matches: ['Example'], related: [] });
const validate = (projects, stories = []) => validateProjectData({ projects, stories });

test('card anchors use rendering slug rules and reject empty or duplicate anchors', () => {
  assert.equal(projectSlug(' Example & Name! '), 'example-name');
  for (const projects of [[project('!!!')], [project('A&B'), project('A B')], [project(), project()]]) {
    assert.throws(() => validate(projects), /content\/projects.json: name at record/);
  }
  assert.doesNotThrow(() => validate([project(), project('Example', 'SEC-02')]));
});

test('cohort and story paths reject unsafe segments and collisions', () => {
  for (const value of ['', '..', '../escape', 'a/b', 'a?b', 'a#b', 'a b']) {
    assert.throws(() => validate([project('Example', value)]), /projects.json: cohort at record/);
    assert.throws(() => validate([project()], [story(value)]), /project-stories.json: slug at record/);
  }
  assert.throws(() => validate([project()], [story(), story()]), /duplicate project path/);
  assert.throws(() => validate([project()], [story('SEC-01')]), /duplicate project path/);
});

test('story references require exact existing names in both fields', () => {
  for (const field of ['matches', 'related']) {
    const item = story();
    item[field] = ['example'];
    assert.throws(() => validate([project()], [item]), new RegExp(`project-stories.json: ${field} at record 0.*unknown project`));
  }
  assert.doesNotThrow(() => validate([project()], [{ ...story(), matches: [], relatedTerms: ['anything'] }]));
});

test('existing content validates and renders unchanged from supplied data', () => {
  const projectData = readProjectData();
  const pages = new Map();
  generateProjects({ projectData, write: (path, html) => pages.set(path, html), layout: (...args) => args[3], escape: String });
  assert.equal(pages.size, 1 + new Set(projectData.projects.map(p => p.cohort)).size + projectData.stories.length);
  assert.match(pages.get('projects/SEC-01/index.html'), /id="blossom"/);
  assert.match(pages.get('projects/blossom/index.html'), /\/projects\/SEC-01\/#blossom/);
});
