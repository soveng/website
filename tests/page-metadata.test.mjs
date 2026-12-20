import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { episodeDescription, generatePodcast, readPodcastEpisodes } from '../scripts/render-podcast.js';
import { metadataTitle } from '../scripts/page-metadata.js';
import { renderLayout } from '../scripts/render-layout.js';

test('episode descriptions decode entities, strip unsafe content and normalize whitespace', () => {
  const description = '<p>A &amp; B &quot;talk&quot; &#x1F600;</p><script>bad()</script><style>bad</style><p>Next\n\t topic.</p>';
  assert.equal(episodeDescription({ description }), 'A & B "talk" 😀 Next topic.');
  const html = renderLayout(() => '', 'Episode', episodeDescription({ description }), '/podcast/test/', 'Body');
  assert.ok(html.includes('content="A &amp; B &quot;talk&quot; 😀 Next topic."'));
  assert.ok(!html.includes('bad()'));
});

test('episode descriptions bound Unicode length, prefer word boundaries and provide fallback', () => {
  const result = episodeDescription({ description: 'Topic '.repeat(60) });
  assert.ok(Array.from(result).length <= 160);
  assert.ok(result.endsWith('Topic…'));
  assert.equal(Array.from(episodeDescription({ description: '😀'.repeat(180) })).length, 160);
  assert.equal(episodeDescription({ title: 'New episode', description: '<script>bad</script>' }), 'New episode on No Solutions.');
  assert.equal(episodeDescription({ 'itunes:summary': '<p>Summary</p>' }), 'Summary');
});

test('every feed episode gets distinct metadata while body and artwork inputs stay intact', () => {
  const episodes = readPodcastEpisodes();
  const pages = [];
  generatePodcast({ episodes, write: () => {}, layout: (...args) => { pages.push(args); return ''; } });
  assert.equal(pages.length, episodes.length + 1);
  assert.equal(new Set(pages.map(page => page[1])).size, pages.length);
  for (const ep of episodes) {
    const page = pages.find(page => page[2] === `/podcast/${ep.slug}/`);
    assert.equal(page[1], episodeDescription(ep));
    assert.ok(Array.from(page[1]).length <= 160);
    assert.equal(page[4], ep['itunes:image']['@_href']);
    assert.ok(page[3].includes(`<h1>${ep.title.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll("'", '&#39;')}</h1>`));
  }
});

test('Nostr metadata titles differ without changing body or preview artwork arguments', () => {
  const body = '<h1>Nostr</h1><a href="/projects/">Projects</a>';
  const titles = ['/nostr.html', '/projects/nostr/'].map(path => {
    let previewArgs;
    const html = renderLayout((...args) => { previewArgs = args; return ''; }, 'Nostr', 'Description', path, body);
    assert.ok(html.includes(body));
    assert.equal(previewArgs[0], 'Nostr');
    assert.ok(html.includes(`<title>${metadataTitle('Nostr', path)} — Sovereign Engineering</title>`));
    return metadataTitle('Nostr', path);
  });
  assert.notEqual(...titles);
  assert.equal(metadataTitle('Other', '/other/'), 'Other');
  const social = readFileSync('scripts/social-preview.js', 'utf8');
  for (const tag of ['og:title', 'twitter:title']) {
    assert.ok(social.includes(`${tag}" content="\${e(metadataTitle(title, path))}"`));
  }
});
