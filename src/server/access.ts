import { creativeMcp } from './creative-mcp';
import { defineMiddleware } from 'astro:middleware';
import { env } from 'cloudflare:workers';
import { authenticate } from './auth';
import { safeReturnPath } from './session';

export const onRequest = defineMiddleware(async (context, next) => {
  const path = context.url.pathname;
  if (path === '/_emdash/api/mcp' && context.request.headers.get('Authorization')?.startsWith('Bearer ')) return creativeMcp(context, next);
  if (!['GET', 'HEAD', 'OPTIONS'].includes(context.request.method) && context.request.headers.get('Origin') !== context.url.origin) {
    return new Response('Origin ditolak', { status: 403 });
  }
  if (path === '/login' || path === '/api/auth/login' || path === '/api/auth/logout') {
    const response = await next();
    response.headers.set('Cache-Control', 'no-store');
    response.headers.set('X-Frame-Options', 'DENY');
    response.headers.set('X-Content-Type-Options', 'nosniff');
    response.headers.set('Referrer-Policy', 'same-origin');
    return response;
  }
  const db = (env as any).DB;
  const bucket = Math.floor(Date.now() / 900000);
  const address = context.request.headers.get('CF-Connecting-IP') || 'local';
  await db.prepare('CREATE TABLE IF NOT EXISTS storyweaver_login_attempts (address TEXT PRIMARY KEY, bucket INTEGER NOT NULL, failures INTEGER NOT NULL)').run();
  const attempt = await db.prepare('SELECT failures FROM storyweaver_login_attempts WHERE address=? AND bucket=?').bind(address, bucket).first();
  if (attempt?.failures >= 10) return new Response('Terlalu banyak percobaan login. Coba lagi dalam 15 menit.', { status: 429, headers: { 'Retry-After': '900' } });
  try {
    await authenticate(context.request);
  } catch {
    if (!(env as any).ADMIN_PASSWORD_HASH) return new Response('Login belum dikonfigurasi oleh administrator.', { status: 503 });
    if (context.request.headers.has('Authorization')) await db.prepare('INSERT INTO storyweaver_login_attempts(address,bucket,failures) VALUES (?,?,1) ON CONFLICT(address) DO UPDATE SET failures=CASE WHEN bucket=excluded.bucket THEN failures+1 ELSE 1 END,bucket=excluded.bucket').bind(address, bucket).run();
    if (context.request.method === 'GET' && !path.startsWith('/api/') && !path.startsWith('/_emdash/api/')) {
      return context.redirect('/login?next=' + encodeURIComponent(safeReturnPath(path + context.url.search)), 303);
    }
    return Response.json({ message: 'Sesi berakhir. Silakan masuk kembali.', loginUrl: '/login' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  }
  const response = await next();
  response.headers.set('Cache-Control', 'private, no-store');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'same-origin');
  return response;
});
