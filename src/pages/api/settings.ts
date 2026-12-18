import type { APIRoute } from 'astro';
import { getRouterKey, saveRouterKey } from '../../server/settings';

export const GET: APIRoute = async () => {
  try { return Response.json({ configured: !!(await getRouterKey()) }); }
  catch { return Response.json({ message: 'Pengaturan gagal dibaca.' }, { status: 503 }); }
};

export const POST: APIRoute = async ({ request }) => {
  try {
    if (Number(request.headers.get('Content-Length')) > 8192) return new Response(null, { status: 413 });
    const { apiKey } = await request.json() as { apiKey?: unknown };
    if (typeof apiKey !== 'string' || !apiKey.trim() || apiKey.length > 4096 || /[\r\n]/.test(apiKey)) return Response.json({ message: 'API key tidak valid.' }, { status: 400 });
    await saveRouterKey(apiKey.trim());
    return Response.json({ configured: true });
  } catch { return Response.json({ message: 'API key gagal disimpan.' }, { status: 503 }); }
};
