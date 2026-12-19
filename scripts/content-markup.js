import { imageSize } from 'image-size';
import { readFileSync } from 'node:fs';
import { escape as e } from './legacy-content.js';

export const date = value =>
  new Date(value).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
const dimensions = src => {
  if (!src.startsWith('/')) return '';
  const { width, height } = imageSize(readFileSync(`public${src}`));
  return ` width="${width}" height="${height}"`;
};
export const image = (src, alt = '', cls = '') =>
  src
    ? `<img class="${cls}"${dimensions(src)} src="${e(src)}" alt="${e(alt)}" loading="lazy" decoding="async">`
    : '';
export const link = (url, label, cls = 'text-link') => `<a class="${cls}" href="${e(url)}">${e(label)}</a>`;
