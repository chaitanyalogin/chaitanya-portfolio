import { readFile, writeFile, readdir, cp } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { siteURL, title, description } from '../lib/metadata.js';
const root = fileURLToPath(new URL('../', import.meta.url));
const out = resolve(root, 'out');
const hashes = new Set();
async function inspect(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) await inspect(path);
    else if (entry.name.endsWith('.html')) {
      const html = await readFile(path, 'utf8');
      for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
        if (!/\bsrc=/.test(match[1]) && match[2]) hashes.add("'sha256-" + createHash('sha256').update(match[2]).digest('base64') + "'");
      }
    }
  }
}
await inspect(out);
let headers = await readFile(resolve(root, 'public/_headers'), 'utf8');
headers = headers.replace("script-src 'self'", "script-src 'self' " + [...hashes].join(' '));
await writeFile(resolve(out, '_headers'), headers);

// Both deployment entrypoints come from the same prerendered React content.
// The portable entry uses native module interactions, without Next's hydration.
const exported = await readFile(resolve(out, 'index.html'), 'utf8');
const body = exported.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1];
if (!body) throw new Error('Export contains no body');
const portableBody = body.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
const safeTitle = title.replaceAll('&', '&amp;');
const baseURL = process.env.PORTFOLIO_SITE_URL || siteURL;
const html = '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#f7f7fb"><title>' + safeTitle + '</title><meta name="description" content="' + description + '"><meta property="og:title" content="' + safeTitle + '"><meta property="og:description" content="' + description + '"><meta property="og:type" content="website"><meta property="og:image" content="' + baseURL + '/assets/reporting-social.png"><meta name="twitter:card" content="summary_large_image"><link rel="canonical" href="' + baseURL + '/"><link rel="icon" href="/assets/favicon.svg"><link rel="stylesheet" href="styles.css"></head><body>' + portableBody + '<script type="module" src="bootstrap.js"></script></body></html>\n';
await cp(resolve(root, 'public/quality'), resolve(root, 'quality'), { recursive: true });
await writeFile(resolve(root, 'index.html'), html);
await writeFile(resolve(root, 'styles.css'), await readFile(resolve(root, 'app/globals.css')));
console.log('Static export and portable entry are aligned. CSP hashes: ' + hashes.size);

