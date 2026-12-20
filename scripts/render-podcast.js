import { readFileSync } from 'node:fs';
import { XMLParser, XMLValidator } from 'fast-xml-parser';
import sanitizeHtml from 'sanitize-html';
import { Parser } from 'htmlparser2';
import { bellMeme } from './bell-meme.js';
import { escapeHtmlOrEmpty as escape } from './escape-html.js';
import { responsiveArtwork } from './podcast-artwork.js';
import { slug, clean } from './page-markdown.js';

const textOnly = html => sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} });
const safeUrl = url => {
  if (!/^https?:\/\//.test(url || "")) throw new Error(`Invalid podcast URL: ${url}`);
  return escape(url);
};

// Return plain text; renderLayout escapes it for metadata attributes.
export function episodeDescription(ep) {
  const parts = [];
  const parser = new Parser({
    ontext: text => parts.push(text),
    onopentag: tag => { if (['p', 'br', 'li', 'div', 'h2', 'h3'].includes(tag)) parts.push(' '); },
    onclosetag: tag => { if (['p', 'li', 'div', 'h2', 'h3'].includes(tag)) parts.push(' '); },
  }, { decodeEntities: true });
  parser.end(sanitizeHtml(ep.description || ep['itunes:summary'] || '', {
    allowedTags: ['p', 'br', 'li', 'div', 'h2', 'h3'], allowedAttributes: {},
  }));
  // Stop at the feed's repeated listening links and chapter lists.
  const text = parts.join('').replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ').replace(/\s+/gu, ' ')
    .split(/ (?:Listen on (?:soveng\.com|sovereignengineering\.io)|In this dialogue:|(?:Books|Articles) mentioned:)/i, 1)[0].trim()
    || `${ep.title} on No Solutions.`;
  const chars = Array.from(text);
  if (chars.length <= 160) return text;
  const excerpt = chars.slice(0, 159).join('');
  const boundary = excerpt.lastIndexOf(' ');
  return (boundary >= 100 ? excerpt.slice(0, boundary) : excerpt).trimEnd() + '…';
}

export function readPodcastEpisodes() {
  const xml = readFileSync("public/dialogues.xml", "utf8");
  if (XMLValidator.validate(xml) !== true) throw new Error("Invalid podcast RSS");
  const channel = new XMLParser({ ignoreAttributes: false, parseTagValue: false }).parse(xml).rss.channel;
  const episodes = (Array.isArray(channel.item) ? channel.item : [channel.item]).map(item => {
    const duration = Number(item["itunes:duration"]);
    const date = new Date(item.pubDate);
    if (!item.title || !Number.isFinite(duration) || !Number.isFinite(date.getTime())) throw new Error("Incomplete podcast episode");
    return { ...item, slug: slug(item.title), date, duration: `${Math.floor(duration / 60)} min` };
  }).sort((a, b) => b.date - a.date);
  if (!episodes.length || new Set(episodes.map(ep => ep.slug)).size !== episodes.length) throw new Error("Missing or duplicate episodes");
  return episodes;
}

export function generatePodcast({ write, layout, episodes }) {
  const meta = ep => `<p class="episode-meta"><time datetime="${ep.date.toISOString()}">${ep.date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</time><span>${ep.duration}</span></p>`;
  const description = "Walking dialogues about freedom tech, open protocols, and the trade-offs of building in the open.";
  const episodeCards = list => list.map(ep => `<article class="episode-card"><a href="/podcast/${ep.slug}/"><img ${responsiveArtwork(ep["itunes:image"]["@_href"], "(max-width: 720px) 80px, 180px")} alt="" loading="lazy" decoding="async"><div>${meta(ep)}<h3>${escape(ep.title)}</h3><p>${textOnly(ep.description.match(/<p[^>]*>([\s\S]*?)<\/p>/)?.[1] || "").slice(0, 350)}</p></div></a></article>`).join("");
  write("podcast/index.html", layout("No Solutions", description, "/podcast/", `
    <header class="podcast-hero">
      <img src="/images/nosolutions-cover.jpg" width="600" height="600" fetchpriority="high" alt="No Solutions dialogue artwork">
      <div><h1>No<br>Solutions.</h1><p class="content-lead">Walking towards a better internet since <a href="https://mempool.space/block/882690" target="_blank" rel="noopener noreferrer">882,690</a>.</p>
      </div>
    </header>
    <figure class="podcast-quote">
      <blockquote cite="https://njump.to/nevent1qqsyeue9x26zdcrz2wx8stvl3kmxw42clqd5n4jgpuvxhemm6q8fyugprfmhxue69uhhq7tjv9kkjepwve5kzar2v9nzucm0d5hsygpm7rrrljungc6q0tuh5hj7ue863q73qlheu4vywtzwhx42a7j9n5psgqqqq3tszvt290"><p>“Once it left its AI psychosis phase it has had some good moments.”</p></blockquote>
      <figcaption>— <a href="https://njump.to/nevent1qqsyeue9x26zdcrz2wx8stvl3kmxw42clqd5n4jgpuvxhemm6q8fyugprfmhxue69uhhq7tjv9kkjepwve5kzar2v9nzucm0d5hsygpm7rrrljungc6q0tuh5hj7ue863q73qlheu4vywtzwhx42a7j9n5psgqqqq3tszvt290">fiatjaf ↗</a></figcaption>
    </figure>
    <div class="content-links podcast-subscribe"><a href="/dialogues.xml">Subscribe via RSS ↗</a><a href="https://podcastindex.org/podcast/7206062">Podcast Index ↗</a><a href="https://njump.to/nosolutions.show">Nostr ↗</a></div>
    <section aria-labelledby="episodes"><div class="archive-heading"><h2 id="episodes">Latest dialogues:</h2></div>
    <div class="episode-list">${episodeCards(episodes.slice(0, 2))}</div></section>
    <div class="podcast-bell-interlude"><div class="bell-scene">${bellMeme}</div></div>
    <section aria-labelledby="dialogue-archive"><div class="archive-heading"><h2 id="dialogue-archive">From the archives:</h2></div>
    <div class="episode-list">${episodeCards(episodes.slice(2))}</div></section>
    <script type="module" src="/src/podcast-page.js"></script>`));
  for (const ep of episodes) {
    const audio = safeUrl(ep.enclosure["@_url"]);
    const transcript = ep["podcast:transcript"];
    const notes = ep["podcast:contentLink"];
    write(`podcast/${ep.slug}/index.html`, layout(`${ep.title} — No Solutions`, episodeDescription(ep), `/podcast/${ep.slug}/`, `
      <a class="text-link" href="/podcast/">← All dialogues</a>
      <header class="episode-hero"><img ${responsiveArtwork(ep["itunes:image"]["@_href"], "(max-width: 720px) 240px, (max-width: 1440px) 29vw, 400px")} fetchpriority="high" alt="Dialogue artwork"><div><p class="section-index">No Solutions</p><h1>${escape(ep.title)}</h1>${meta(ep)}
      <audio controls preload="none" aria-label="${escape(ep.title)}"><source src="${audio}" type="${escape(ep.enclosure["@_type"] || "audio/mpeg")}">Your browser does not support audio playback.</audio>
      <div class="content-links"><a href="${audio}">Open audio ↗</a>${ep.link ? `<a href="${safeUrl(ep.link.replace("njump.me", "njump.to"))}">Discuss on Nostr ↗</a>` : ""}${notes ? `<a href="${safeUrl(notes["@_href"])}">Show notes ↗</a>` : ""}${transcript ? `<a href="${safeUrl(transcript["@_url"])}">Transcript ↗</a>` : ""}</div></div></header>
      <section class="prose show-notes" aria-label="Dialogue notes">${clean(ep.description)}</section>
      <a class="text-link" href="/podcast/">← All dialogues</a>`, ep["itunes:image"]["@_href"]));
  }
}
