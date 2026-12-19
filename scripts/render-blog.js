import { readFrontmatter } from './frontmatter.js';
import { readdirSync } from 'node:fs';
import { site } from './social-preview.js';
import { escape as e, richMarkdown as md, blogArticles } from './legacy-content.js';
import { date, image, link } from './content-markup.js';

export function generateBlog({ write, layout, writeAsset }) {
  const historical = readdirSync('content/historical-blog').map(file => {
    const { data, body } = readFrontmatter('content/historical-blog/' + file);
    const name = file.replace(/\.md$/, '');
    const path = `/${name.slice(0, 4)}/${name.slice(5, 7)}/${name.slice(8, 10)}/${name.slice(11)}.html`;
    return { ...data, body, path, date: name.slice(0, 10) };
  });
  for (const post of historical) {
    write(
      post.path.slice(1),
      layout(
        post.title,
        post.description,
        post.path,
        `<article class="blog-article">${link('/blog/', '← All articles')}<header><p class="section-index">${date(post.date)} / Archive</p><h1>${e(post.title)}</h1>${image('/' + post.image, post.title, 'reading-cover')}</header><div class="prose article-body">${md(post.body)}</div></article>`
      )
    );
  }

  const articles = blogArticles();
  const header = `<header class="library-hero"><h1>Blog</h1><p class="content-lead">Notes from the frontier of freedom tech.</p><span id="blog-follow">${link('/blog/rss.xml', 'Subscribe via RSS ↗')}</span></header>`;
  write(
    'blog/index.html',
    layout(
      'Blog',
      'Notes from the frontier of freedom tech.',
      '/blog/',
      `${header}<div class="blog-grid">${articles
        .map(
          a =>
            `<article class="blog-card">` +
            `<a href="/blog/${a.slug}/">${image(a.image, a.title)}<time datetime="${new Date(a.publishedAt * 1000).toISOString()}">${date(a.publishedAt * 1000)}</time>` +
            `<h2>${e(a.title)}</h2>` +
            `</a>` +
            `<p>${e(a.summary)}</p>` +
            `</article>`
        )
        .join('')}</div>` +
        `<p id="blog-podcast">${link('/podcast/', 'Listen to dialogues →')}</p>` +
        `<section class="reading-section">` +
        `<h2>Earlier posts</h2>` +
        `<div class="blog-grid">${historical
          .map(
            post =>
              `<article class="blog-card">${link(post.path, post.title)}<p>${e(post.description)}</p></article>`
          )
          .join('')}</div></section>`
    )
  );
  for (const a of articles) {
    write(
      `blog/${a.slug}/index.html`,
      layout(
        a.title,
        a.summary || a.title,
        `/blog/${a.slug}/`,
        `<article class="blog-article">${link('/blog/', '← All articles')}<header>` +
          `<p class="section-index">` +
          `<time datetime="${new Date(a.publishedAt * 1000).toISOString()}">${date(a.publishedAt * 1000)}</time>` +
          `</p>` +
          `<h1>${e(a.title)}</h1>${a.summary ? `<p class="content-lead">${e(a.summary)}</p>` : ''}${image(a.image, a.title, 'reading-cover')}</header>` +
          `<div class="prose article-body">${a.html}</div>${renderBlogActivity(a)}<div class="article-footer">${link(a.url, 'Join the discussion ↗')}${link('/blog/', '← All articles')}</div>` +
          `</article>` +
          `<script type="module" src="/src/blog/entry.js">` +
          `</script>`
      )
    );
  }

  writeAsset(
    'public/blog/rss.xml',
    `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>The Sovereign Engineering Blog</title><link>${site}/blog/</link><description>Notes from the frontier of freedom tech.</description>${articles
      .map(
        a =>
          `<item><title>${e(a.title)}</title><link>${site}/blog/${a.slug}/</link><guid>${site}/blog/${a.slug}</guid><pubDate>${new Date(a.publishedAt * 1000).toUTCString()}</pubDate><description>${e(a.html)}</description></item>`
      )
      .join('')}</channel></rss>`
  );
}

function renderBlogActivity(a) {
  return (
    `<section class="blog-activity" data-blog-activity data-article-address="30023:83d999a148625c3d2bb819af3064c0f6a12d7da88f68b2c69221f3a746171d19:${e(a.identifier)}" data-article-id="${a.id}" data-relays="wss://nos.lol wss://relay.damus.io" data-profile-relays="wss://nos.lol wss://relay.damus.io wss://relay.vertexlab.io" aria-label="Reactions and comments">` +
    `<p data-reaction-status role="status">Loading reactions…</p>` +
    `<div class="blog-reaction-list" data-reaction-list hidden>` +
    `</div>` +
    `<p data-comment-status role="status">Loading comments…</p>` +
    `<ol class="blog-comment-list" data-comment-list hidden>` +
    `</ol>` +
    `<noscript>` +
    `<a href="${e(a.url)}">Join the discussion on Nostr ↗</a>` +
    `</noscript>` +
    `</section>`
  );
}
