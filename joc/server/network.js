// A page opened as "localhost" cannot be reached from a phone. This finds the address that can.
const LOCAL = /^(localhost|127\.0\.0\.1)(:|$)/;

export function lanAddress(host, interfaces) {
  if (!LOCAL.test(host)) return null; // on the internet, the address is already the right one
  const addresses = Object.values(interfaces).flat();
  return addresses.find((a) => a.family === 'IPv4' && !a.internal)?.address ?? null;
}
