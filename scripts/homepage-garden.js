import { escapeHtml } from './escape-html.js';

export const featuredStorySlugs = [
  'blossom',
  'nutzaps',
  'wikifreedia',
  'nsite',
  'zapstore',
  'tollgate',
  'fips',
];
const species = new Set(['cherry', 'cashew', 'banyan', 'papyrus', 'dandelion', 'mangrove', 'mycelium']);

export function homepageGarden(stories) {
  const replacements = new Map();
  for (const slug of featuredStorySlugs) {
    const story = stories.find(item => item.slug === slug);
    if (
      typeof story?.name !== 'string' ||
      !story.name.trim() ||
      !species.has(story.plant?.species) ||
      !Number.isSafeInteger(story.plant?.seed) ||
      story.plant.seed < 1
    ) {
      throw new Error(`Invalid or missing homepage story: ${slug}`);
    }
    for (const [field, value] of Object.entries({
      name: story.name,
      href: `/projects/${story.slug}/`,
      species: story.plant.species,
      seed: story.plant.seed,
    }))
      replacements.set(`{{garden.${slug}.${field}}}`, escapeHtml(String(value)));
  }
  return html =>
    html.replace(/\{\{garden\.[^}]+\}\}/g, token => {
      if (!replacements.has(token)) throw new Error(`Unknown homepage garden field: ${token}`);
      return replacements.get(token);
    });
}
