import { env } from 'cloudflare:workers';
import { verifyPassword } from './password';

export async function authenticate(request: Request) {
  const email = verifyPassword(request.headers.get('Authorization'), (env as any).ADMIN_PASSWORD_HASH);
  if (!email) throw new Error('Autentikasi diperlukan');
  return { email, name: email.split('@')[0], role: 50 };
}

