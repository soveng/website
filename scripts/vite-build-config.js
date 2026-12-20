import { bellMeme } from './bell-meme.js';
import { renderFonts } from './render-fonts.js';
import { renderMenu, renderNavLinks } from './render-navigation.js';
import { preserveLegacyFragments } from './legacy-fragments.js';
import { renderApply } from './render-apply.js';
import { renderFooter } from './render-footer.js';
import { renderTestimonials } from './generate-projects.js';
import { generatePages } from './generate-pages.js';

export function buildConfig() {
  const testimonials = renderTestimonials();
  const { pages, homePreview, renderGarden } = generatePages();
  return {
    pages,
    transformIndexHtml(html, ctx) {
      if (ctx.path !== '/index.html' && ctx.path !== '/') return html;
      return preserveLegacyFragments(renderGarden(html)
        .replace('<!-- BELL_MEME -->', () => bellMeme)
        .replace('<!-- FONT_STYLES -->', () => renderFonts())
        .replace('<!-- NAV_LINKS -->', () => renderNavLinks())
        .replace('<!-- SITE_MENU -->', () => renderMenu())
        .replace('<!-- SOCIAL_PREVIEW -->', () => homePreview)
        .replace('<!-- TESTIMONIALS -->', () => testimonials)
        .replace('<!-- FOOTER -->', () => renderFooter())
        .replace('<!-- APPLY -->', () => renderApply()), '/');
    },
  };
}
