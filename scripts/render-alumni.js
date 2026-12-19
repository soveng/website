import { json, escape as e, safeImage } from './legacy-content.js';
import { projectSlug } from './generate-projects.js';
import { date, image, link } from './content-markup.js';

const letterId = letter => 'alumni-' + (letter === '#' ? 'other' : letter.toLowerCase());
const profileName = p => p.displayName || p.name || p.npub;

export function generateAlumni({ write, layout }) {
  const profiles = json('alumni')
    .filter(p => p.picture || p.about)
    .sort(
      (a, b) =>
        profileName(a).localeCompare(profileName(b), undefined, { sensitivity: 'base' }) ||
        a.npub.localeCompare(b.npub)
    );
  const letter = p => {
    const initial = profileName(p).normalize('NFD')[0].toUpperCase();
    return /^[A-Z]$/.test(initial) ? initial : '#';
  };
  const letters = [...new Set(profiles.map(letter))].sort();
  const seen = new Set();
  const cards = profiles
    .map(p => {
      const initial = letter(p);
      const anchor = seen.has(initial) ? '' : ` id="${letterId(initial)}"`;
      seen.add(initial);
      return (
        `<article class="alumni-card"${anchor}>` +
        `<a href="https://npub.world/${e(p.npub)}">` +
        `<span class="alumni-avatar" aria-hidden="true">` +
        `<span>${e(profileName(p).slice(0, 2).toUpperCase())}</span>${image(safeImage(p.picture), '', 'profile-picture')}</span>` +
        `<h2>${e(profileName(p))}</h2>` +
        `<p class="alumni-handle">${e(p.nip05 || p.name || p.npub.slice(0, 16) + '…')}</p>` +
        `</a>${p.about ? `<p class="alumni-about">${e(p.about)}</p>` : ''}</article>`
      );
    })
    .join('');
  write(
    'alumni/index.html',
    layout(
      'Alumni',
      'Builders, designers, and founders from Sovereign Engineering working on a freer internet with Bitcoin, Nostr, and open protocols.',
      '/alumni/',
      `
    <header class="library-hero"><h1 id="alumni-title">Alumni</h1><p class="content-lead">Builders, designers, and founders from Sovereign Engineering working on a freer internet with Bitcoin, Nostr, and open protocols.</p>${link(profiles[0]?.source.membershipSourceUrl || 'https://njump.me/sovereignengineering.io', 'Follow alumni on Nostr')}</header>
    <section id="alumni-directory"><nav class="alumni-alphabet" aria-label="Jump to alumni by first letter">${letters.map(l => link('#' + letterId(l), l, '')).join('')}</nav>
    <div class="alumni-grid">${cards}</div></section>
    <section class="reading-section" id="alumni-podcast-title"><h2>Alumni Dialogues</h2><p>Listen to recorded dialogues with Gigi and Sovereign Engineering alumni on the No Solutions podcast.</p>${link('/podcast/', 'Listen to No Solutions →')}</section><script type="module" src="/src/restored.js"></script>`
    )
  );

  return profiles;
}

export function generateMedia({ write, layout, profiles, projectData }) {
  const { stories, projects } = projectData;
  write(
    'media/index.html',
    layout(
      'Media',
      'External dialogues with Sovereign Engineering alumni.',
      '/media/',
      `<header class="library-hero">` +
        `<p class="section-index">Media appearances</p>` +
        `<h1>External Dialogues</h1>` +
        `<p class="content-lead">Our <a href="https://following.space/d/sier9e7ih6k2?p=83d999a148625c3d2bb819af3064c0f6a12d7da88f68b2c69221f3a746171d19">alumni</a> show up on other people's podcasts from time to time, talking about Sovereign Engineering and what they built (and why). We try to keep track of these conversations here. You can find our "internal" dialogues at <a href="/podcast">No Solutions</a>.</p>` +
        `</header>` +
        `<ol class="media-list">${json('media')
          .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
          .map(m => renderMediaRow(m, profiles, stories, projects))
          .join('')}</ol>`
    )
  );
}

function renderMediaRow(m, profiles, stories, projects) {
  const alumniLinks = m.alumniNpubs
    .map(n => {
      const p = profiles.find(p => p.npub === n);
      return p ? link(`https://npub.world/${n}`, profileName(p), '') : '';
    })
    .join(' ');
  const projectLinks = m.projectNames
    .map(n => {
      const s = stories.find(s => s.name.toLowerCase() === n.toLowerCase() || s.matches.includes(n));
      const p = projects.find(p => p.name === n);
      return link(
        s ? `/projects/${s.slug}/` : p ? `/projects/${p.cohort}/#${projectSlug(n)}` : '/projects/',
        n,
        ''
      );
    })
    .join(' ');
  return (
    `<li class="media-row" id="${e(m.id)}">` +
    `<a href="${e(m.url)}">${image(safeImage(m.imageUrl), m.imageAlt)}</a>` +
    `<div>` +
    `<p class="section-index">${date(m.publishedAt)} · ${Math.floor(m.durationSeconds / 60)} min ${e(m.language || '')}</p>` +
    `<h2>${link(m.url, `${m.source}${m.episodeNumber ? ' #' + m.episodeNumber : ''}`, '')}</h2>` +
    `<p>${e(m.description)}</p>` +
    `<div class="media-related">${alumniLinks}${projectLinks}</div>` +
    `</div>` +
    `</li>`
  );
}
