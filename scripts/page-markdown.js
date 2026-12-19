import { marked } from 'marked';
import sanitizeHtml from 'sanitize-html';

export const slug = title => title.replace(/^#/, "").replace(/[^a-zA-Z0-9\s-]/g, "").trim().replace(/\s+/g, "-").toLowerCase();
export const clean = html => sanitizeHtml(html, {
  allowedTags: sanitizeHtml.defaults.allowedTags,
  allowedAttributes: { a: ["href", "title", "target", "rel"] },
  allowedSchemes: ["https", "http", "mailto"],
  transformTags: { a: (tagName, attrs) => ({ tagName, attribs: { ...attrs, href: (attrs.href || "").replace(/^https:\/\/sovereignengineering\.io\/podcast\//, "/podcast/"), ...(attrs.href?.startsWith('https://sovereignengineering.typeform.com/') ? { target: '_blank', rel: 'noopener noreferrer' } : {}) } }) },
});
export const markdown = text => clean(marked.parse(text || ""));
