import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSession, sessionEmail, safeReturnPath, SESSION_COOKIE, SESSION_AGE } from '../src/server/session.ts';
import { ADMIN_EMAILS } from '../src/server/password.ts';
test('sessions accept both admins and reject tampering, expiry and secret rotation', () => {
  const now = 1700000000000;
  for (const email of ADMIN_EMAILS) {
    const token = createSession(email, 'fixture-secret', now);
    const cookie = `${SESSION_COOKIE}=${token}`;
    assert.equal(sessionEmail(cookie, 'fixture-secret', now + 1000), email);
    assert.equal(sessionEmail(cookie, 'different-secret', now), null);
    assert.equal(sessionEmail(cookie, 'fixture-secret', now + SESSION_AGE * 1000), null);
    const altered = (token[0] === 'A' ? 'B' : 'A') + token.slice(1);
    assert.equal(sessionEmail(`${SESSION_COOKIE}=${altered}`, 'fixture-secret', now), null);
  }
  assert.throws(() => createSession('stranger@example.com', 'fixture-secret'));
  assert.equal(sessionEmail(null, 'fixture-secret'), null);
});
test('login return URL stays on site and preserves handoff query', () => {
  for (const bad of ['https://evil.invalid', '//evil.invalid', '/\\evil.invalid', '/login', '/api/auth/login', '/\r\nevil']) assert.equal(safeReturnPath(bad), '/');
  assert.equal(safeReturnPath('/?scriptHandoff=abc'), '/?scriptHandoff=abc');
  assert.equal(safeReturnPath('/script-studio'), '/script-studio');
});
