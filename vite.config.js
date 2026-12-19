import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { defineConfig, normalizePath } from 'vite';

const legacyRedirects = JSON.parse(readFileSync('content/legacy-redirects.json', 'utf8'));

function canonicalRoutes(server, pages) {
  const routes = new Set(pages.map(normalizePath)
    .filter(path => path.endsWith('/index.html'))
    .map(path => '/' + path.slice(0, -'/index.html'.length)));
  server.middlewares.use((request, response, next) => {
    const url = new URL(request.url, 'http://localhost');
    const legacy = legacyRedirects[url.pathname.replace(/\/$/, '')];
    if (legacy) {
      response.writeHead(308, { Location: legacy + (legacy.includes('#') ? '' : url.search) });
      response.end();
      return;
    }
    if (!routes.has(url.pathname)) return next();
    response.writeHead(308, { Location: url.pathname + '/' + url.search });
    response.end();
  });
}

function configurePreviewServer(server) {
  const dist = resolve(server.config.root, server.config.build.outDir);
  if (!existsSync(join(dist, 'index.html'))) throw new Error('Run npm run build before preview.');
  canonicalRoutes(server, readdirSync(dist, { recursive: true }));
  return () => server.middlewares.use((request, response, next) => {
    const path = new URL(request.url, 'http://localhost').pathname;
    if (existsSync(join(dist, path))) return next();
    response.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    response.end(readFileSync(join(dist, '404.html')));
  });
}

export default defineConfig(async ({ isPreview }) => {
  const name = 'canonical-content-routes';
  if (isPreview) return { appType: 'mpa', plugins: [{ name, configurePreviewServer }] };

  // Generators read editable content at import time. Preview only needs the built pages.
  const { buildConfig } = await import('./scripts/vite-build-config.js');
  const { pages, transformIndexHtml } = buildConfig();
  return {
    appType: 'mpa',
    plugins: [{ name, transformIndexHtml, configureServer: server => canonicalRoutes(server, pages) }],
    build: { rollupOptions: { input: ['index.html', ...pages] } },
  };
});
