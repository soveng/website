import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {site} from './social-preview.js';
export function prepareRelease(pages, staged) {
  const write = (path, content) => staged ? staged.set(path, content) : writeFileSync(path, content);
  const read = path => staged?.get(path) ?? readFileSync(path);
  const paths=['/',...pages.filter(p=>p!=='404.html').map(p=>'/'+p.replace(/index\.html$/,''))];
  const urls=paths.map(path=>`<url><loc>${site}${path}</loc></url>`).join('');
  const sitemap=`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`;
  write('public/sitemap.xml',sitemap);
  write('public/sitemap-0.xml',sitemap);
  write('public/sitemap-index.xml',`<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>${site}/sitemap.xml</loc></sitemap></sitemapindex>`);
  write('public/robots.txt',`User-agent: *\n${process.env.VERCEL_ENV==='preview'?'Disallow: /':'Allow: /'}\nSitemap: ${site}/sitemap.xml\n`);
  if (!staged) mkdirSync('public/podcast-social',{recursive:true});
  for(const file of pages.filter(p=>/^podcast\/[^/]+\/index.html$/.test(p))) {
    const html=read(file).toString();const image=new URL(html.match(/property="og:image" content="([^"]+)"/)[1]);
    write(`public/podcast-social/${file.split('/')[1]}.png`,read(`public${image.pathname}`));
  }
}
