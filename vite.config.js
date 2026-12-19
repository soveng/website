import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { defineConfig } from 'vite';

const legacyRedirects = JSON.parse(readFileSync("content/legacy-redirects.json", "utf8"));
function canonicalRoutes(server, routes) {
  server.middlewares.use((request, response, next) => {
    const url = new URL(request.url, "http://localhost");
    const legacy = legacyRedirects[url.pathname.replace(/\/$/, '')];
    if (legacy) { response.writeHead(308, {Location:legacy + (url.search && !legacy.includes('#') ? url.search : '')}); response.end(); return; }
    if (!routes.has(url.pathname)) return next();
    response.writeHead(308, { Location: url.pathname + "/" + url.search });
    response.end();
  });
}

export default defineConfig(async ({ isPreview }) => {
  // Preview routes belong to the built site, independent of editable content.
  const setup = isPreview ? null : (await import('./scripts/vite-build-config.js')).buildConfig();
  const pages = setup?.pages ?? (existsSync('dist')
    ? readdirSync('dist', { recursive: true }).filter(path => path.endsWith('/index.html'))
    : []);
  const routes = new Set(pages.filter(path => path.endsWith('/index.html')).map(path => '/' + path.replace(/\/index\.html$/, '')));
  return {
    appType: 'mpa',
    plugins: [{
      name: 'canonical-content-routes',
      ...(setup && { transformIndexHtml: setup.transformIndexHtml }),
      configureServer: server => canonicalRoutes(server, routes),
      configurePreviewServer(server) {
        canonicalRoutes(server, routes);
        return () => server.middlewares.use((request, response, next) => {
          const path = new URL(request.url, 'http://localhost').pathname;
          if (existsSync(`dist${path}`)) return next();
          response.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
          response.end(readFileSync('dist/404.html'));
        });
      },
    }],
    build: { rollupOptions: { input: ['index.html', ...pages] } },
  };
});
