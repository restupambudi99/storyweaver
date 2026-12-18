import { timingSafeEqual, pbkdf2Sync } from 'node:crypto';

export const ADMIN_EMAILS = ['restupambudi1991@gmail.com', 'arenkabiz.id@gmail.com'];

export function verifyPassword(header: string | null, stored: string | undefined) {
  if (!stored || !header?.startsWith('Basic ') || header.length > 2048) return null;
  try {
    const raw = atob(header.slice(6));
    const colon = raw.indexOf(':');
    if (colon < 0) return null;
    const email = raw.slice(0, colon).trim().toLowerCase();
    const password = raw.slice(colon + 1);
    const [salt, hash] = stored.split(':');
    if (!salt || !hash || password.length > 256) return null;
    const actual = pbkdf2Sync(password, salt, 100000, 32, 'sha256');
    const expected = Buffer.from(hash, 'hex');
    return actual.length === expected.length && timingSafeEqual(actual, expected) && ADMIN_EMAILS.includes(email) ? email : null;
  } catch { return null; }
}
