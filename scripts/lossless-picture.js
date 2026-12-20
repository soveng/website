import { existsSync } from 'node:fs';
import { escapeHtml } from './escape-html.js';

// Only opt in explicitly paired artwork. Unrelated WebP files may have different crops.
export function losslessSource(src) {
  if (!src.startsWith('/') || !src.endsWith('.png')) return '';
  const webp = src.slice(0, -4) + '-lossless.webp';
  if (!existsSync(`public${webp}`)) return '';
  return `<source type="image/webp" srcset="${escapeHtml(webp)}">`;
}

export function losslessPicture(src, img) {
  const source = losslessSource(src);
  return source ? `<picture class="lossless">${source}${img}</picture>` : img;
}
