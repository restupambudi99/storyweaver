import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pbkdf2Sync } from 'node:crypto';
import { verifyPassword, ADMIN_EMAILS } from '../src/server/password.ts';
const secret = 'test-salt:' + pbkdf2Sync('test-password', 'test-salt', 100000, 32, 'sha256').toString('hex');
const basic = (email: string, password = 'test-password') => 'Basic ' + Buffer.from(`${email}:${password}`).toString('base64');
test('kedua admin diterima, akun lain dan password salah ditolak', () => {
  for (const email of ADMIN_EMAILS) assert.equal(verifyPassword(basic(email), secret), email);
  assert.equal(verifyPassword(basic('unknown@example.com'), secret), null);
  assert.equal(verifyPassword(basic(ADMIN_EMAILS[0], 'wrong'), secret), null);
});
test('header rusak dan konfigurasi kosong ditolak', () => {
  for (const header of [null, '', 'Bearer test', 'Basic !!!', 'Basic ' + 'a'.repeat(3000)]) assert.equal(verifyPassword(header, secret), null);
  assert.equal(verifyPassword(basic(ADMIN_EMAILS[0]), undefined), null);
  assert.equal(verifyPassword(basic(ADMIN_EMAILS[0]), 'broken'), null);
});
