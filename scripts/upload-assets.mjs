// Uploads every git-tracked file under public/assets to Vercel Blob,
// preserving the repo path as the Blob pathname (assets/...), so the app only
// needs to prefix the store origin (NEXT_PUBLIC_ASSET_BASE_URL).
//
// Run locally: npm run assets:upload
// Never run inside a Vercel Function (4.5 MB request limit there).
import { execFileSync } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { put } from '@vercel/blob';

const TOKEN = process.env.Latente_READ_WRITE_TOKEN ?? process.env.BLOB_READ_WRITE_TOKEN;
if (!TOKEN) {
  console.error('Missing Latente_READ_WRITE_TOKEN (or BLOB_READ_WRITE_TOKEN). Run with: node --env-file=.env.local');
  process.exit(1);
}

const MULTIPART_THRESHOLD = 100 * 1024 * 1024;
const CONCURRENCY = 4;
const RETRIES = 3;

const CONTENT_TYPES = {
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.svg': 'image/svg+xml',
};

const tracked = execFileSync('git', ['ls-files', '-z', '--', 'public/assets'], { encoding: 'utf8' })
  .split('\0')
  .filter(Boolean);

const entries = [];
for (const file of tracked) {
  const abs = path.resolve(file);
  try {
    const { size } = await stat(abs);
    entries.push({ file, abs, size });
  } catch {
    console.warn(`skip (missing on disk): ${file}`);
  }
}

// Biggest first: the 170 MB video gets the band to itself while small files
// drain around it.
entries.sort((a, b) => b.size - a.size);

async function upload(entry) {
  const pathname = entry.file.replace(/^public\//, '');
  const contentType = CONTENT_TYPES[path.extname(entry.file).toLowerCase()];
  for (let attempt = 1; ; attempt++) {
    try {
      // Fresh stream per attempt; sendfile-sized bodies stay out of memory.
      const body = Readable.toWeb(createReadStream(entry.abs));
      const result = await put(pathname, body, {
        access: 'public',
        addRandomSuffix: false,
        allowOverwrite: true,
        multipart: entry.size > MULTIPART_THRESHOLD,
        contentType,
        token: TOKEN,
      });
      return { ...entry, pathname, url: result.url };
    } catch (err) {
      if (attempt >= RETRIES) throw err;
      await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
    }
  }
}

let next = 0;
let done = 0;
const results = [];

async function worker() {
  while (next < entries.length) {
    const entry = entries[next++];
    const result = await upload(entry);
    results.push(result);
    done += 1;
    console.log(`[${done}/${entries.length}] ${result.pathname}`);
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

const origins = new Set(results.map((r) => new URL(r.url).origin));
if (origins.size !== 1) {
  console.error(`Unexpected origins: ${[...origins].join(', ')}`);
  process.exit(1);
}

for (const result of results) {
  const urlPath = new URL(result.url).pathname;
  if (urlPath !== `/${result.pathname}`) {
    console.error(`Pathname mismatch: ${result.url} (expected /${result.pathname})`);
    process.exit(1);
  }
}

const [origin] = origins;
console.log(`\nUploaded ${results.length} files.`);
console.log(`Add to .env.local and to Vercel (Production, Preview, Development):`);
console.log(`NEXT_PUBLIC_ASSET_BASE_URL=${origin}`);
