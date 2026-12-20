import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { homepageGarden, featuredStorySlugs } from '../scripts/homepage-garden.js';
import { readProjectData } from '../scripts/generate-projects.js';

test('homepage keeps order and shared seeds', () => {
  const { stories } = readProjectData();
  const html = homepageGarden(stories.reverse())(readFileSync('index.html', 'utf8'));
  assert.deepEqual(
    [...html.matchAll(/data-seed="(\d+)"/g)].map(match => Number(match[1])),
    featuredStorySlugs.map(slug => stories.find(story => story.slug === slug).plant.seed)
  );
  assert.deepEqual(
    [...html.matchAll(/<h3><a href="\/projects\/([^/]+)\/">/g)].map(match => match[1]),
    featuredStorySlugs
  );
  assert.ok(!html.includes('{{garden.'));
});

test('missing and invalid featured records fail before rendering', () => {
  const { stories } = readProjectData();
  assert.throws(
    () => homepageGarden(stories.filter(story => story.slug !== 'fips')),
    /missing homepage story: fips/
  );
  for (const plant of [undefined, { species: 'unknown', seed: 1 }, { species: 'cherry', seed: 0 }]) {
    assert.throws(
      () => homepageGarden(stories.map(story => (story.slug === 'blossom' ? { ...story, plant } : story))),
      /homepage story: blossom/
    );
  }
});

test('garden fields follow story records without interpreting inserted text', () => {
  const { stories } = readProjectData();
  const story = stories.find(item => item.slug === 'blossom');
  story.name = 'A & B $& {{garden.fips.name}}';
  story.plant.seed = 42;
  const render = homepageGarden(stories);
  const html = render(readFileSync('index.html', 'utf8'));
  assert.match(html, /data-species="cherry" data-seed="42"/);
  assert.equal(html.split('A &amp; B $&amp; {{garden.fips.name}}').length - 1, 2);
  assert.throws(() => render('{{garden.blossom.typo}}'), /Unknown homepage garden field/);
});
