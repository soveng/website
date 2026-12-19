import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { defineConfig, normalizePath } from 'vite';
import vercelConfig from './vercel.json' with { type: 'json' };
import { literalRedirects } from './scripts/legacy-redirects.js';

const legacyRedirects = literalRedirects(vercelConfig);

function refreshContent(server) {
  const content = normalizePath(resolve(server.config.root, 'content')) + '/';
  let timer;
  server.watcher.on('all', (event, file) => {
    if (!['add', 'change', 'unlink'].includes(event)) return;
    if (!normalizePath(resolve(file)).startsWith(content) || !/\.(json|md)$/.test(file)) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (server.httpServer && !server.httpServer.listening) return;
      server.restart().catch(error => server.config.logger.error(error.stack || error.message));
    }, 100);
  });
}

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
    plugins: [{
      name,
      transformIndexHtml,
      configureServer(server) {
        canonicalRoutes(server, pages);
        refreshContent(server);

        // Vite resolves clean URLs before this hook. Deleted archive pages can still exist on disk.
        const current = new Set(['/index.html', ...pages.map(page => '/' + normalizePath(page))]);
        return () => server.middlewares.use((request, response, next) => {
          const path = new URL(request.url, 'http://localhost').pathname;
          if (!path.endsWith('.html') || current.has(decodeURIComponent(path))) return next();
          response.writeHead(404).end();
        });
      },
    }],
    build: { rollupOptions: { input: ['index.html', ...pages] } },
  };
});
