import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { getRouterKey } from '../../../server/settings';

export const ALL: APIRoute = async ({ request, params }) => {
  const allowed = new Map([['models', 'GET'], ['models/image', 'GET'], ['chat/completions', 'POST'], ['images/generations', 'POST']]);
  if (allowed.get(params.path || '') !== request.method) return Response.json({ message: 'Rute tidak tersedia' }, { status: 404 });
  let key: string | null;
  try { key = await getRouterKey(); } catch { return Response.json({ message: 'Pengaturan 9Router gagal dibaca.' }, { status: 503 }); }
  if (!key) return Response.json({ message: 'API key belum diisi. Masukkan key pada Pengaturan 9Router lalu klik Simpan.' }, { status: 503 });
  const body = request.method === 'POST' ? await request.text() : undefined;
  if (body && new TextEncoder().encode(body).length > 25 * 1024 * 1024) return Response.json({ message: 'Ukuran permintaan maksimal 25 MB.' }, { status: 413 });
  try {
    const base = new URL((env as any).NINEROUTER_BASE_URL || 'https://9routers.vpsarenka.site/v1');
    if (base.protocol !== 'https:') throw new Error('Endpoint harus HTTPS');
    const response = await fetch(`${base.href.replace(/\/$/, '')}/${params.path}`, {
      method: request.method, body,
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Accept: request.headers.get('Accept') || 'application/json' },
      redirect: 'error', signal: AbortSignal.timeout(180000),
    });
    return new Response(response.body, { status: response.status, headers: { 'Content-Type': response.headers.get('Content-Type') || 'application/json', 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ message: '9Router tidak dapat dihubungi. Coba kembali.' }, { status: 502 });
  }
};
