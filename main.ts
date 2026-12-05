// Publishes this entry's bounty list: reads BOUNTY.json beside this file,
// checks its shape, and writes it to /output for make.fun to read.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const sourcePath = join(import.meta.dirname, 'BOUNTY.json');
const targetDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const targetPath = join(targetDir, 'BOUNTY.json');

function abort(reason: string): never {
  console.error(`error: ${reason}`);
  process.exit(1);
}

function loadDocument(path: string): unknown {
  let text: string;
  try {
    text = readFileSync(path, 'utf8');
  } catch (cause) {
    abort(`cannot read ${path}: ${(cause as Error).message}`);
  }
  try {
    return JSON.parse(text);
  } catch (cause) {
    abort(`${path} is not valid JSON: ${(cause as Error).message}`);
  }
}

function extractLinks(document: unknown): string[] {
  const list = (document as { bounties?: unknown } | null)?.bounties;
  if (!Array.isArray(list) || list.length === 0) {
    abort('"bounties" must be a non-empty array');
  }
  return list.map((item: unknown, position: number) => {
    if (typeof item !== 'string' || item.trim() === '') {
      abort(`bounties[${position}] must be a non-empty string`);
    }
    // A typo or bare slug should fail here, before anything is written.
    if (!item.startsWith('https://') || !URL.canParse(item)) {
      abort(`bounties[${position}] is not an https:// URL: ${item}`);
    }
    console.log(`ok [${position + 1}/${list.length}] ${item}`);
    return item;
  });
}

const links = extractLinks(loadDocument(sourcePath));

mkdirSync(targetDir, { recursive: true });
writeFileSync(targetPath, JSON.stringify({ bounties: links }, null, 2) + '\n');

console.log(`Found ${links.length} bounty URL(s); wrote ${targetPath}`);
