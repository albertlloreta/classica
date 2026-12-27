// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest';
import { keepAwake } from '../../web/awake.js';

afterEach(() => {
  delete navigator.wakeLock;
  vi.restoreAllMocks();
});
const pageIs = (state) => {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state);
  document.dispatchEvent(new Event('visibilitychange'));
};

test('asks again each time that the page is seen', () => {
  const request = vi.fn().mockRejectedValue(new Error('low battery'));
  navigator.wakeLock = { request };
  keepAwake();
  expect(request.mock.calls).toEqual([['screen']]);
  pageIs('hidden');
  expect(request).toHaveBeenCalledTimes(1);
  pageIs('visible');
  expect(request).toHaveBeenCalledTimes(2);
});

test('does nothing in browsers that cannot', () => {
  expect(keepAwake).not.toThrow();
});
