// Serves the static site, including /en/, and /api/. Compression is left to Dokku's nginx.
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { adapt } from './adapt.js';
import { locate } from './locate.js';

// Files of any other type are not served
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

const CACHE = {
  '.woff2': 'public, max-age=31536000, immutable',
  '.jpg': 'public, max-age=604800',
  '.png': 'public, max-age=604800',
  '.webp': 'public, max-age=604800',
};
const REVALIDATE = 'no-cache'; // everything else is checked with its ETag on every use

const MISSING = new Set(['ENOENT', 'ENOTDIR', 'EISDIR']);

function sendText(res, status, message, headers) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', ...headers });
  res.end(message);
}

// The API answers with codes, never with sentences: each page shows them in its own language
function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': TYPES['.json'], 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

function redirect(res, location) {
  res.writeHead(301, { Location: location });
  res.end();
}

export function createApp({ root, sourceUrl }) {
  async function sendFile(req, res, { file, english }) {
    const extension = path.extname(file);
    const type = TYPES[extension];
    if (!type) return sendText(res, 404, 'Not found');

    let body;
    try {
      body = await readFile(path.join(root, file));
    } catch (error) {
      if (MISSING.has(error.code)) return sendText(res, 404, 'Not found');
      throw error;
    }
    if (extension === '.html') body = Buffer.from(adapt(body.toString(), { english, sourceUrl }));

    const etag = `W/"${createHash('sha256').update(body).digest('base64url')}"`;
    const headers = { ETag: etag, 'Cache-Control': CACHE[extension] ?? REVALIDATE };
    if (req.headers['if-none-match'] === etag) {
      res.writeHead(304, headers);
      return res.end();
    }
    res.writeHead(200, { ...headers, 'Content-Type': type, 'Content-Length': body.length });
    res.end(body); // Node leaves the body out for HEAD
  }

  async function handle(req, res) {
    const url = new URL('http://localhost' + req.url);
    if (url.pathname === '/api/health') return sendJson(res, 200, { ok: true });
    if (url.pathname.startsWith('/api/')) return sendJson(res, 404, { error: 'not_found' });

    if (req.method !== 'GET' && req.method !== 'HEAD')
      return sendText(res, 405, 'Method not allowed', { Allow: 'GET, HEAD' });
    if (url.pathname === '/robots.txt') return sendText(res, 200, 'User-agent: *\nDisallow: /\n');

    const pathname = decodeURIComponent(url.pathname);
    const found = locate(pathname);
    if (!found) return sendText(res, 404, 'Not found');
    // A folder without its final slash, including /en
    const folder = locate(pathname + '/');
    if (folder && existsSync(path.join(root, folder.file)))
      return redirect(res, `${url.pathname}/${url.search}`);
    return sendFile(req, res, found);
  }

  return http.createServer((req, res) => {
    handle(req, res).catch((error) => {
      if (error instanceof URIError) return sendText(res, 400, 'Bad request');
      console.error(req.method, req.url, error);
      sendText(res, 500, 'Server error');
    });
  });
}
