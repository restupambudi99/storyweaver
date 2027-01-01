import { createHmac, timingSafeEqual } from 'node:crypto';
import { ADMIN_EMAILS } from './password.ts';

export const SESSION_COOKIE = '__Host-storyweaver-session';
export const SESSION_AGE = 7 * 24 * 60 * 60;
export function createSession(email: string, secret: string, now = Date.now()) {
  if (!secret || !ADMIN_EMAILS.includes(email)) throw new Error('Akun tidak diizinkan');
  const payload = Buffer.from(JSON.stringify({ email, expires: now + SESSION_AGE * 1000 })).toString('base64url');
  return payload + '.' + createHmac('sha256', secret).update('storyweaver-session:' + payload).digest('base64url');
}
export function sessionEmail(cookie: string | null, secret: string | undefined, now = Date.now()): string | null {
  if (!secret || !cookie || cookie.length > 16000) return null;
  try {
    const token = cookie.split(';').map(s => s.trim()).find(s => s.startsWith(SESSION_COOKIE + '='))?.slice(SESSION_COOKIE.length + 1);
    if (!token || token.length > 1024) return null;
    const [payload, signature, extra] = token.split('.');
    if (!payload || !signature || extra) return null;
    const expected = createHmac('sha256', secret).update('storyweaver-session:' + payload).digest();
    const actual = Buffer.from(signature, 'base64url');
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return ADMIN_EMAILS.includes(data.email) && Number.isFinite(data.expires) && data.expires > now && data.expires <= now + SESSION_AGE * 1000 ? data.email : null;
  } catch { return null; }
}
export function safeReturnPath(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || /[\\\r\n]/.test(value)) return '/';
  try {
    const url = new URL(value, 'https://storyweaver.invalid');
    if (url.origin !== 'https://storyweaver.invalid' || ['/login', '/api/auth/login', '/api/auth/logout'].includes(url.pathname.replace(/\/$/, ''))) return '/';
    return url.pathname + url.search;
  } catch { return '/'; }
}
