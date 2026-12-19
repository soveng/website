import { site } from './social-preview.js';

export function prepareRelease(pages, writeAsset) {
  const paths=['/',...pages.filter(p=>p!=='404.html').map(p=>'/'+p.replace(/index\.html$/,''))];
  const urls=paths.map(path=>`<url><loc>${site}${path}</loc></url>`).join('');
  const sitemap=`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`;
  writeAsset('public/sitemap.xml',sitemap);
  writeAsset('public/sitemap-0.xml',sitemap);
  writeAsset('public/sitemap-index.xml',`<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>${site}/sitemap.xml</loc></sitemap></sitemapindex>`);
  writeAsset('public/robots.txt',`User-agent: *\n${process.env.VERCEL_ENV==='preview'?'Disallow: /':'Allow: /'}\nSitemap: ${site}/sitemap.xml\n`);
}
