import { readFileSync } from 'node:fs';
import { parse } from 'yaml';

export function parseFrontmatter(source, filename) {
  const opening = /^---\r?\n/.exec(source);
  if (!opening) throw new Error(`${filename}: missing opening frontmatter fence`);
  const closing = /^---$/gm;
  closing.lastIndex = opening[0].length;
  const fence = closing.exec(source);
  if (!fence) throw new Error(`${filename}: missing closing frontmatter fence`);
  let data;
  try {
    data = parse(source.slice(opening[0].length, fence.index));
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('metadata must be a mapping');
    }
  } catch (error) {
    throw new Error(`${filename}: invalid frontmatter: ${error.message}`, { cause: error });
  }
  return { data, body: source.slice(fence.index + fence[0].length) };
}

export function readFrontmatter(filename) {
  return parseFrontmatter(readFileSync(filename, 'utf8'), filename);
}
