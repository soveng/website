import { metadataTitle } from './page-metadata.js';
import { escapeHtmlOrEmpty as escape } from './escape-html.js';
import { renderFonts } from './render-fonts.js';
import { renderMenu, renderNavLinks } from './render-navigation.js';
import { renderFooter } from './render-footer.js';
import { renderApplicationBanner } from './render-apply.js';

export function renderLayout(socialPreview, title, description, path, body, image = "/images/nosolutions-og.jpg") {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#080808">
  <title>${escape(metadataTitle(title, path))} — Sovereign Engineering</title>
  <meta name="description" content="${escape(description)}">
  ${socialPreview(title, description, path, image)}
  <link rel="alternate" type="application/rss+xml" title="${path.startsWith("/blog/") ? "Sovereign Engineering Blog" : "No Solutions"}" href="${path.startsWith("/blog/") ? "/blog/rss.xml" : "/dialogues.xml"}">
  ${renderFonts()}
  <link rel="stylesheet" href="/src/styles.css">
</head>
<body class="content-page">
  <a class="skip-link" href="#content">Skip to content</a>
  <nav class="nav" aria-label="Main navigation">
    <a class="nav-brand" href="/" aria-label="Sovereign Engineering home"><img src="/src/assets/brandmark.svg" width="350" height="406" alt=""><span>Sovereign<br>Engineering</span></a>
    ${renderNavLinks(path)}
  </nav>
  ${renderMenu()}
  <script type="module" src="/src/navigation.js"></script>
  <main id="content" class="content-shell${path === "/mountain/" ? " mountain-shell" : ""}">${body}</main>
  ${['/mountain/', '/fips/'].includes(path) ? '' : renderApplicationBanner()}
  ${renderFooter(path === "/mountain/" ? "mountain" : "sea")}
  <script type="module" src="/src/footer-animation.js"></script>
</body>
</html>`;
}
