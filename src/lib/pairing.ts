// The pairing code `iris pair` prints: http://<computer>:<port>#<token>
// The token is only ever kept on the phone (see store.ts); nothing here has a default address.

export type Pairing = { base: string; token: string };

const TOKEN = /^[A-Za-z0-9_\-.~]{16,200}$/;

export class PairingError extends Error {}

export function parsePairing(input: string): Pairing {
  const text = input.trim();
  const hash = text.indexOf('#');
  if (hash < 0) throw new PairingError('missing-token');
  const address = text.slice(0, hash);
  const token = decodeURIComponent(text.slice(hash + 1));
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    throw new PairingError('bad-address');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new PairingError('bad-address');
  if (!url.hostname || url.username || url.password) throw new PairingError('bad-address');
  if (!TOKEN.test(token)) throw new PairingError('bad-token');
  return { base: `${url.protocol}//${url.host}`, token };
}

// For showing which computer the phone is paired with, without the token.
export function describe(p: Pairing | null): string {
  return p ? p.base.replace(/^https?:\/\//, '') : '';
}
