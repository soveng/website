import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { artworkKey, artworkWidths, artworkSource } from './podcast-artwork.js';
import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { XMLParser } from 'fast-xml-parser';

// Keep source artwork local so social rendering never depends on remote images.
const directory = 'public/images/dialogue-covers';
mkdirSync(directory, { recursive: true });
const feed = new XMLParser({ ignoreAttributes: false }).parse(readFileSync('public/dialogues.xml', 'utf8'));
for (const episode of feed.rss.channel.item) {
  const url = episode['itunes:image']['@_href'];
  const key = artworkKey(url);
  const file = `${directory}/${key}`;
  if (["jpg", "png"].some(ext => existsSync(`${file}.${ext}`))) continue;
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`Artwork download failed: ${episode.title} (${response.status})`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const ext = bytes[0] === 0xff && bytes[1] === 0xd8 ? "jpg" : bytes.subarray(0,8).toString("hex") === "89504e470d0a1a0a" ? "png" : null;
  if (!ext) throw new Error(`Unsupported artwork format: ${episode.title}`);
  writeFileSync(`${file}.${ext}`, bytes);
}
console.log(`Episode artwork synced for ${feed.rss.channel.item.length} dialogues.`);

// Derived display images are generated from the cached originals; feeds and social art stay unchanged.
const responsiveDirectory = 'public/images/dialogue-responsive';
mkdirSync(responsiveDirectory, { recursive: true });
const manifestPath = '.vite/podcast-artwork.json';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
// Include the implementation so changes to encoder inputs invalidate the cache.
const recipe = hash(Buffer.concat([
  readFileSync(new URL(import.meta.url)),
  Buffer.from(JSON.stringify({ widths: artworkWidths, versions: sharp.versions })),
]));
let previous = {};
try {
  const cached = JSON.parse(readFileSync(manifestPath, 'utf8'));
  if (cached.recipe === recipe) previous = cached.outputs ?? {};
} catch {
  // Missing or malformed metadata requires regeneration.
}

const outputs = {};
const urls = new Set(feed.rss.channel.item.map(episode => episode['itunes:image']['@_href']));
for (const url of urls) {
  const key = artworkKey(url);
  const source = readFileSync(artworkSource(url));
  const sourceHash = hash(source);
  // Limit concurrent encodes to the widths of one cover.
  await Promise.all(artworkWidths.map(async width => {
    const name = `${key}-${width}.webp`;
    const output = `${responsiveDirectory}/${name}`;
    const cached = previous[name];
    if (cached?.source === sourceHash && existsSync(output) && hash(readFileSync(output)) === cached.digest) {
      outputs[name] = cached;
      return;
    }
    const bytes = await sharp(source).rotate().resize({ width }).webp({ quality: 82 }).toBuffer();
    writeFileSync(output, bytes);
    outputs[name] = { source: sourceHash, digest: hash(bytes) };
  }));
}

// Only publish metadata for the current feed after every width succeeds.
mkdirSync('.vite', { recursive: true });
const temporary = `${manifestPath}.${process.pid}.tmp`;
writeFileSync(temporary, JSON.stringify({ recipe, outputs }));
renameSync(temporary, manifestPath);
