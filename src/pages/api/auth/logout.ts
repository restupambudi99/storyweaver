import type { APIRoute } from 'astro';
import { SESSION_COOKIE } from '../../../server/session';
export const POST: APIRoute = async () => new Response(null, { status: 303, headers: {
  Location: '/login',
  'Set-Cookie': `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`,
  'Cache-Control': 'no-store',
} });
