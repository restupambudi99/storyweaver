import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { verifyPassword } from '../../../server/password';
import { createSession, safeReturnPath, SESSION_COOKIE, SESSION_AGE } from '../../../server/session';

export const POST: APIRoute = async ({ request }) => {
  const secret = (env as any).ADMIN_PASSWORD_HASH;
  if (!secret) return new Response('Login belum dikonfigurasi.', { status: 503 });
  const body = await request.text();
  if (body.length > 4096) return new Response('Permintaan terlalu besar.', { status: 413 });
  const form = new URLSearchParams(body);
  const next = safeReturnPath(form.get('next'));
  const db = (env as any).DB;
  const address = request.headers.get('CF-Connecting-IP') || 'local';
  const bucket = Math.floor(Date.now() / 900000);
  await db.prepare('CREATE TABLE IF NOT EXISTS storyweaver_login_attempts (address TEXT PRIMARY KEY, bucket INTEGER NOT NULL, failures INTEGER NOT NULL)').run();
  const attempt = await db.prepare('SELECT failures FROM storyweaver_login_attempts WHERE address=? AND bucket=?').bind(address, bucket).first();
  const fail = (error: string) => new Response(null, { status: 303, headers: { Location: '/login?error=' + error + '&next=' + encodeURIComponent(next), 'Cache-Control': 'no-store' } });
  if (attempt?.failures >= 10) return fail('limited');
  const emailInput = (form.get('email') || '').trim().toLowerCase();
  const password = form.get('password') || '';
  const header = 'Basic ' + Buffer.from(emailInput + ':' + password).toString('base64');
  const email = verifyPassword(header, secret);
  if (!email) {
    await db.prepare('INSERT INTO storyweaver_login_attempts(address,bucket,failures) VALUES (?,?,1) ON CONFLICT(address) DO UPDATE SET failures=CASE WHEN bucket=excluded.bucket THEN failures+1 ELSE 1 END,bucket=excluded.bucket').bind(address, bucket).run();
    return fail('credentials');
  }
  await db.prepare('DELETE FROM storyweaver_login_attempts WHERE address=?').bind(address).run();
  return new Response(null, { status: 303, headers: {
    Location: next,
    'Set-Cookie': `${SESSION_COOKIE}=${createSession(email, secret)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_AGE}`,
    'Cache-Control': 'no-store',
  } });
};
