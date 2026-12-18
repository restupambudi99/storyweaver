import { env } from 'cloudflare:workers';

async function database() {
  const db = (env as any).DB;
  await db.prepare('CREATE TABLE IF NOT EXISTS storyweaver_settings (name TEXT PRIMARY KEY, value TEXT NOT NULL)').run();
  return db;
}

async function encryptionKey() {
  const secret = (env as any).ADMIN_PASSWORD_HASH;
  if (!secret) throw new Error('Secret enkripsi belum tersedia');
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
  return crypto.subtle.importKey('raw', hash, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

export async function saveRouterKey(value: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await encryptionKey(), new TextEncoder().encode(value));
  const record = JSON.stringify({ iv: Array.from(iv), data: Array.from(new Uint8Array(encrypted)) });
  const db = await database();
  await db.prepare('INSERT INTO storyweaver_settings(name,value) VALUES (?,?) ON CONFLICT(name) DO UPDATE SET value=excluded.value').bind('router_key', record).run();
}

export async function getRouterKey(): Promise<string | null> {
  if ((env as any).NINEROUTER_API_KEY) return (env as any).NINEROUTER_API_KEY;
  const db = await database();
  const row = await db.prepare('SELECT value FROM storyweaver_settings WHERE name=?').bind('router_key').first();
  if (!row) return null;
  const record = JSON.parse(row.value);
  const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(record.iv) }, await encryptionKey(), new Uint8Array(record.data));
  return new TextDecoder().decode(decrypted);
}
