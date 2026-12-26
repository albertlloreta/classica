import { expect, test } from 'vitest';
import { lanAddress } from '../../server/network.js';

const interfaces = {
  lo0: [{ family: 'IPv4', internal: true, address: '127.0.0.1' }],
  en0: [
    { family: 'IPv6', internal: false, address: 'fe80::1' },
    { family: 'IPv4', internal: false, address: '192.168.1.20' },
  ],
};

test.each(['localhost:8080', 'localhost', '127.0.0.1:8080', '127.0.0.1'])(
  'a page at %s gets the address in the local network',
  (host) => expect(lanAddress(host, interfaces)).toBe('192.168.1.20'),
);

test.each(['joc.example.org', '192.168.1.20:8080', 'localhost.example.org', 'my-localhost:80'])(
  'a page at %s does not need it',
  (host) => expect(lanAddress(host, interfaces)).toBeNull(),
);

test('there may be no network', () => {
  expect(lanAddress('localhost', { lo0: interfaces.lo0 })).toBeNull();
});
