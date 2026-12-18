import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const origin = 'https://storyweaver.arenka.biz.id';
const password = process.env.STORYWEAVER_ADMIN_PASSWORD;
if (!password) throw new Error('STORYWEAVER_ADMIN_PASSWORD diperlukan');
const accounts = ['restupambudi1991@gmail.com', 'arenkabiz.id@gmail.com'];
const auth = email => 'Basic ' + Buffer.from(`${email}:${password}`).toString('base64');
for (const email of accounts) {
  const response = await fetch(`${origin}/_emdash/api/admin/users`, { headers: { Authorization: auth(email) } });
  assert.equal(response.status, 200, `Login ${email}`);
  const result = await response.json();
  assert(result.data.items.some(user => user.email === email && user.role === 50), 'Role admin harus 50');
  console.log(`Admin aktif: ${email}`);
}

mkdirSync('.secrets', { recursive: true });
const path = '.secrets/mcp.json';
const tokens = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};
const scopes = ['content:read', 'content:write', 'media:read', 'media:write', 'schema:read', 'schema:write', 'settings:read', 'settings:manage'];
for (const client of ['codex', 'claude', 'muse']) {
  if (!tokens[client]) {
    const response = await fetch(`${origin}/_emdash/api/admin/api-tokens`, {
      method: 'POST', headers: { Authorization: auth(accounts[0]), Origin: origin, 'X-EmDash-Request': '1', 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: `Story Weaver ${client}`, scopes }),
    });
    const result = await response.json();
    assert.equal(response.status, 201, JSON.stringify(result.error));
    assert.equal(typeof result.data.token, 'string');
    tokens[client] = result.data;
    writeFileSync(path, JSON.stringify(tokens, null, 2));
  }
  const response = await fetch(`${origin}/_emdash/api/mcp`, {
    method: 'POST', headers: { Authorization: `Bearer ${tokens[client].token}`, 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }),
  });
  assert.equal(response.status, 200);
  const body = await response.text();
  const result = response.headers.get('content-type')?.includes('text/event-stream')
    ? body.split(/\r?\n/).filter(line => line.startsWith('data:')).map(line => JSON.parse(line.slice(5).trim())).find(message => message.id === 1)
    : JSON.parse(body);
  assert(Array.isArray(result?.result?.tools), JSON.stringify(result?.error));
  console.log(`MCP ${client}: ${result.result.tools.length} tools tersedia`);
}
