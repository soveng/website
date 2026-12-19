// Keep host rules and route expressions in Vercel, outside the local path lookup.
export function literalRedirects(config) {
  const redirects = Object.create(null);
  for (const rule of config.redirects || []) {
    if ('has' in rule || 'missing' in rule) continue;
    const { source, destination } = rule;
    if (typeof source !== 'string' || !/^\/[A-Za-z0-9._~%/-]*$/.test(source)) continue;
    if (rule.permanent !== true) throw new Error(`Redirect must be permanent: ${source}`);
    const key = source.replace(/\/$/, '');
    const expected = key.split('/').at(-1).includes('.') ? key : key + '/';
    if (source !== expected) {
      throw new Error(`Invalid redirect trailing slash: ${source}`);
    }
    if (typeof destination !== 'string' || !destination) throw new Error(`Missing redirect destination: ${source}`);
    if (Object.hasOwn(redirects, key)) throw new Error(`Duplicate redirect source: ${source}`);
    redirects[key] = destination;
  }
  return redirects;
}
