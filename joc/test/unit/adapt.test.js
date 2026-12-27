import { expect, test } from 'vitest';
import { adapt } from '../../server/adapt.js';

const sourceUrl = 'https://example.org/source';
const page =
  '<html lang="ca"><script>a("https://visites.albert-lloreta.workers.dev");b("https://visites.albert-lloreta.workers.dev")</script>' +
  '<a href="https://github.com/albertlloreta/classica">1</a><a href="https://github.com/albertlloreta/classica">2</a>';
const rest =
  '<script>a("");b("")</script>' +
  '<a href="https://example.org/source">1</a><a href="https://example.org/source">2</a>';

test('visits are not reported and source links lead to this copy', () => {
  expect(adapt(page, { english: false, sourceUrl })).toBe('<html lang="ca">' + rest);
});

test('English pages say that they are in English', () => {
  expect(adapt(page, { english: true, sourceUrl })).toBe('<html lang="en">' + rest);
});
