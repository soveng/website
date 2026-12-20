import { renderCreationLoop } from './render-creation-loop.js';
import { renderWeeklyLoop } from './render-weekly-loop.js';
import { renderLifePath } from './render-life-path.js';
import { renderDialogos } from './render-dialogos.js';
import { readFrontmatter } from './frontmatter.js';
import { imageSize } from 'image-size';
import { readdirSync, readFileSync } from 'node:fs';
import { json, frontmatter, escape as e, slug, richMarkdown as md } from './legacy-content.js';
import { losslessSource } from './lossless-picture.js';
import { link } from './content-markup.js';

const quote = q =>
  q
    ? `<figure class="reading-quote"><blockquote>${e(q.quote)}</blockquote><figcaption>— ${e(q.author)}</figcaption></figure>`
    : '';

export function generateReading({ write, layout }) {
  const quotes = json('philosophy-quotes');
  const rhythm = json('weekly-rhythm');
  for (const name of ['concept', 'philosophy', 'loop']) {
    const data = frontmatter(name);
    const lead = quotes.find(q =>
      name === 'concept'
        ? q.id === 'berdyaev-beginning-end'
        : name === 'loop'
          ? q.id === 'will-durant-excellence'
          : data.intro.quote_section && q.section === data.intro.quote_section
    );
    const sections =
      name === 'loop'
        ? [
            ...rhythm.schedule.map(day => ({
              id: slug(day.day),
              title: day.day,
              content: day.description,
              image: day.image,
            })),
            ...(data.sections || []),
          ]
        : data.sections;
    const sectionMarkup = sections.map(s => link('#' + s.id, s.title, '')).join('');
    write(
      `${name}/index.html`,
      layout(
        data.title,
        data.description,
        `/${name}/`,
        `<header class="reading-hero"><h1>${e(data.title)}</h1><div class="prose content-lead">${md(data.intro.content)}</div>${name === 'loop' ? renderWeeklyLoop() : ''}</header>${quote(lead)}${name === 'philosophy' ? renderLifePath() : ''}${name === 'concept' ? renderDialogos() : ''}
      <div class="reading-layout"><nav class="reading-menu" aria-label="On this page"><span class="reading-menu-label" aria-hidden="true">On this page</span>${name === 'concept' ? link('#dia-logos', 'Dia-Logos', '') : ''}${sectionMarkup}</nav><div>
      ${name === 'loop' ? quote(quotes.find(q => q.id === 'epictetus-habits')) : ''}
      ${sections.map(section => renderSection(section, quotes, name === 'loop')).join('')}
      ${name === 'loop' ? link('/podcast/', 'Next: Listen to some of our conversations →') : ''}</div></div>
      <script type="module" src="/src/reading-artwork.js"></script>`
      )
    );
  }

  for (const file of readdirSync('content/historical-pages')) {
    const { data, body } = readFrontmatter(`content/historical-pages/${file}`);
    const path = `/${file.replace(/\.md$/, '.html')}`;
    write(
      path.slice(1),
      layout(
        data.title,
        data.description,
        path,
        `<article class="blog-article"><header class="library-hero"><p class="section-index">From the original website / Archive</p><h1>${e(data.title)}</h1></header><div class="prose article-body">${md(body)}</div></article>`
      )
    );
  }
}

function readingImage(src, title) {
  const { width, height } = imageSize(readFileSync(`public${src}`));
  return `<picture class="reading-artwork" style="aspect-ratio:${width}/${height}">
    ${losslessSource(src)}
    <img width="${width}" height="${height}" src="${e(src)}" alt="${e(title)}" loading="lazy" decoding="async">
  </picture>`;
}

function renderSection(s, quotes, isLoop) {
  const anchors = [...(s.legacyAnchors || [])];
  if (isLoop && s.id === 'the-weekend') anchors.unshift('weekend-walks');
  if (isLoop && s.id === 'monday-movement') anchors.unshift('monday-mornings');
  if (isLoop && s.id === 'thursday-time-off') anchors.unshift('thursday-build-day');
  const content = md(s.content);
  const src = s.image && '/assets/images/' + s.image;
  const bullets = s.bulletpoints?.length && s.bulletpoints.map(point => `<li>${md(point)}</li>`).join('');
  const pullquote = s.pullquote || (s.quote_section && quotes.find(q => q.section === s.quote_section));
  return (
    `<section class="reading-section" id="${e(s.id)}">` +
    anchors.map(id => `<span class="legacy-anchor" id="${e(id)}"></span>`).join('') +
    `<h2>${e(s.title)}</h2><div class="prose">${content}${bullets ? `<ul>${bullets}</ul>` : ''}</div>
      ${s.image ? (s.id === 'weekly-loop' ? renderCreationLoop() : readingImage(src, s.title)) : ''}
      ${quote(pullquote)}<div class="prose">${md(s.afterContent || '')}</div>${s.link ? link(s.link, 'Explore more →') : ''}</section>`
  );
}
