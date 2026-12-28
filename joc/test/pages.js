// The real pages of the game with a stand-in for the server, for the unit tests
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { vi } from 'vitest';

const WEB = path.resolve(import.meta.dirname, '../web');

export const t = (text, ...values) => `t(${[text, ...values].join('|')})`;

export function openPage(file) {
  const html = readFileSync(path.join(WEB, file), 'utf8');
  document.body.innerHTML = html.match(/<body[^>]*>(.*)<\/body>/s)[1];
}

export const text = (id) => document.getElementById(id).textContent;
export const visible = (id) => !document.getElementById(id).hidden;

/** jsdom's dialogs can't be opened or closed */
export function fakeDialog() {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
}

/** answers['GET rooms/CDFG'] is the data, the code of an error, or a function that returns either */
export function fakeServer(answers) {
  const requests = [];
  vi.stubGlobal('fetch', async (url, { method, headers }) => {
    const request = `${method} ${url.replace('/api/', '')}`;
    requests.push([request, headers.Authorization?.replace('Bearer ', '')]);
    let answer = answers[request];
    if (typeof answer === 'function') answer = await answer();
    if (answer === undefined) throw new Error(`unexpected request: ${request}`);
    const failed = typeof answer === 'string';
    return { ok: !failed, json: async () => (failed ? { error: answer } : answer) };
  });
  return requests;
}
