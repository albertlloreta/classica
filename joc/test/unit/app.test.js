import { chmod, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { createApp } from '../../server/app.js';

const SITE = {
  'index.html': '<html lang="ca"><a href="https://github.com/albertlloreta/classica">codi</a>',
  'radio/index.html': '<html lang="ca">ràdio',
  'radio/radio.js': '// https://github.com/albertlloreta/classica',
  'radio/cataleg.json': '{"é":1}',
  'estil.css': 'a{}',
  'logo/icona.svg': '<svg/>',
  'img/a.jpg': 'jpg',
  'img/a.png': 'png',
  'favicon.ico': 'ico',
  'img/a.webp': 'webp',
  'fonts/a.woff2': 'woff2',
  'joc/web/index.html': '<html lang="ca">joc',
  'joc/server/app.js': 'private',
  LICENSE: 'no type',
  'unreadable.json': '{}',
};
let root, server, port;

beforeAll(async () => {
  root = await mkdtemp(path.join(tmpdir(), 'classica-'));
  for (const [file, content] of Object.entries(SITE)) {
    await mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await writeFile(path.join(root, file), content);
  }
  await mkdir(path.join(root, 'folder.json'));
  await chmod(path.join(root, 'unreadable.json'), 0);
  server = createApp({
    root,
    sourceUrl: 'https://example.org/source',
    titles: '{"é":1}',
    works: new Map([['w', { level: 'easy', region: [] }]]),
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  port = server.address().port;
});

afterAll(async () => {
  server.closeAllConnections();
  server.close();
  await rm(root, { recursive: true });
});

// Plain requests: fetch would tidy the paths and hide some of the headers
function request(url, { method = 'GET', headers } = {}) {
  return new Promise((done, fail) => {
    http
      .request({ host: '127.0.0.1', port, path: url, method, headers }, async (res) => {
        const parts = [];
        for await (const part of res) parts.push(part);
        done({
          status: res.statusCode,
          headers: res.headers,
          body: Buffer.concat(parts).toString(),
        });
      })
      .on('error', fail)
      .end();
  });
}

describe('API', () => {
  test('health check', async () => {
    const res = await request('/api/health');
    expect(res).toMatchObject({ status: 200, body: '{"ok":true}' });
    expect(res.headers).toMatchObject({
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    });
  });

  test('creates games, with the real time', async () => {
    const created = JSON.parse((await request('/api/rooms', { method: 'POST' })).body);
    const headers = { Authorization: `Bearer ${created.key}` };
    const state = await request(`/api/rooms/${created.code}`, { headers });
    expect(state).toMatchObject({ status: 200, body: expect.stringContaining('"players":[]') });
  });

  test('browsers keep the list of titles', async () => {
    const first = await request('/api/titles');
    expect(first).toMatchObject({ status: 200, body: '{"é":1}' });
    expect(first.headers).toMatchObject({
      'content-type': 'application/json; charset=utf-8',
      'content-length': '8',
      'cache-control': 'no-cache',
    });
    const headers = { 'If-None-Match': first.headers.etag };
    expect(await request('/api/titles', { headers })).toMatchObject({ status: 304, body: '' });
    expect((await request('/api/titles', { method: 'POST' })).status).toBe(405);
  });

  test('unknown addresses answer with a code', async () => {
    expect(await request('/api/nothing')).toMatchObject({
      status: 404,
      body: '{"error":"not_found"}',
    });
  });
});

describe('files', () => {
  test.each([
    ['/', 'text/html; charset=utf-8', 'no-cache'],
    ['/radio/radio.js', 'text/javascript; charset=utf-8', 'no-cache'],
    ['/estil.css', 'text/css; charset=utf-8', 'no-cache'],
    ['/radio/cataleg.json', 'application/json; charset=utf-8', 'no-cache'],
    ['/logo/icona.svg', 'image/svg+xml', 'no-cache'],
    ['/favicon.ico', 'image/x-icon', 'public, max-age=604800'],
    ['/img/a.jpg', 'image/jpeg', 'public, max-age=604800'],
    ['/img/a.png', 'image/png', 'public, max-age=604800'],
    ['/img/a.webp', 'image/webp', 'public, max-age=604800'],
    ['/fonts/a.woff2', 'font/woff2', 'public, max-age=31536000, immutable'],
  ])('%s is sent as %s', async (url, type, cache) => {
    const res = await request(url);
    expect(res.status).toBe(200);
    expect(res.headers).toMatchObject({ 'content-type': type, 'cache-control': cache });
  });

  test('pages are adapted, in Catalan and English', async () => {
    const link = '<a href="https://example.org/source">codi</a>';
    expect((await request('/')).body).toBe('<html lang="ca">' + link);
    expect((await request('/en/')).body).toBe('<html lang="en">' + link);
    expect((await request('/en/joc/')).body).toBe('<html lang="en">joc');
  });

  test('other files are sent as they are, with their size in bytes', async () => {
    for (const url of ['/radio/cataleg.json', '/en/radio/cataleg.json']) {
      const res = await request(url);
      expect(res.body).toBe(SITE['radio/cataleg.json']);
      expect(res.headers['content-length']).toBe('8');
    }
    expect((await request('/radio/radio.js')).body).toBe(SITE['radio/radio.js']);
  });

  test('a file that has not changed is not sent again', async () => {
    const { etag } = (await request('/estil.css')).headers;
    expect(etag).toMatch(/^W\/"[\w-]{43}"$/);
    const again = await request('/estil.css', { headers: { 'If-None-Match': etag } });
    expect(again).toMatchObject({ status: 304, body: '' });
    expect(again.headers).toMatchObject({ etag, 'cache-control': 'no-cache' });
    const other = await request('/', { headers: { 'If-None-Match': etag } });
    expect(other.status).toBe(200);
  });

  test('HEAD sends the headers alone', async () => {
    const res = await request('/estil.css', { method: 'HEAD' });
    expect(res).toMatchObject({ status: 200, body: '' });
    expect(res.headers['content-length']).toBe('3');
  });

  test.each([
    '/nothing.html',
    '/estil.css/x.js',
    '/folder.json',
    '/LICENSE',
    '/joc/server/app.js',
    '/.git/config',
    '/%2e%2e/x.js',
  ])('%s is not found', async (url) => {
    expect(await request(url)).toMatchObject({
      status: 404,
      body: 'Not found',
      headers: { 'content-type': 'text/plain; charset=utf-8' },
    });
  });
});

test.each([
  ['/en', '/en/'],
  ['/radio', '/radio/'],
  ['/en/radio?x=1', '/en/radio/?x=1'],
  ['/joc', '/joc/'],
])('%s redirects to %s', async (from, to) => {
  const res = await request(from);
  expect(res).toMatchObject({ status: 301, headers: { location: to }, body: '' });
});

test('search engines are asked not to index this copy', async () => {
  expect(await request('/robots.txt')).toMatchObject({
    status: 200,
    body: 'User-agent: *\nDisallow: /\n',
  });
});

test('other methods are refused', async () => {
  expect(await request('/', { method: 'POST' })).toMatchObject({
    status: 405,
    headers: { allow: 'GET, HEAD' },
    body: 'Method not allowed',
  });
});

test('a malformed address is a bad request', async () => {
  expect(await request('/%zz')).toMatchObject({ status: 400, body: 'Bad request' });
});

test('unexpected errors are logged, and not explained to the visitor', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  expect(await request('/unreadable.json')).toMatchObject({ status: 500, body: 'Server error' });
  expect(log).toHaveBeenCalledWith(
    'GET',
    '/unreadable.json',
    expect.objectContaining({ code: 'EACCES' }),
  );
  log.mockRestore();
});
