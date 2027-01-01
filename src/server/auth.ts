import { env } from 'cloudflare:workers';
import { sessionEmail } from './session';

export async function authenticate(request: Request) {
  const secret = (env as any).ADMIN_PASSWORD_HASH;
  const email = sessionEmail(request.headers.get('Cookie'), secret);
  if (!email) throw new Error('Autentikasi diperlukan');
  return { email, name: email.split('@')[0], role: 50 };
}

