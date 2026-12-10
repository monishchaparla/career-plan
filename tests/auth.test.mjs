import { test } from 'node:test';
import assert from 'node:assert/strict';
import { passcodeHash, safeEqual, gateMode } from '../web/src/lib/auth.ts';

test('passcodeHash is stable, hex, and differs per passcode', async () => {
  const a = await passcodeHash('secret');
  assert.match(a, /^[0-9a-f]{64}$/);
  assert.equal(a, await passcodeHash('secret'));
  assert.notEqual(a, await passcodeHash('Secret'));
});

test('safeEqual', () => {
  assert.equal(safeEqual('abc', 'abc'), true);
  assert.equal(safeEqual('abc', 'abd'), false);
  assert.equal(safeEqual('abc', 'abcd'), false);
});

test('gateMode fails closed in production without a passcode', () => {
  const saved = { p: process.env.APP_PASSCODE, n: process.env.NODE_ENV };
  delete process.env.APP_PASSCODE;
  process.env.NODE_ENV = 'production';
  assert.equal(gateMode(), 'locked');
  process.env.NODE_ENV = 'development';
  assert.equal(gateMode(), 'open');
  process.env.APP_PASSCODE = 'x';
  assert.equal(gateMode(), 'passcode');
  if (saved.p === undefined) delete process.env.APP_PASSCODE; else process.env.APP_PASSCODE = saved.p;
  process.env.NODE_ENV = saved.n;
});

test('checkGoogleClaims accepts only this app, verified, allowed, unexpired', async () => {
  const { checkGoogleClaims } = await import('../web/src/lib/auth.ts');
  const ok = { aud: 'cid', iss: 'https://accounts.google.com', email: 'Me@Gmail.com', email_verified: 'true', exp: '2000000000' };
  const now = 1_900_000_000_000;
  assert.equal(checkGoogleClaims(ok, 'cid', 'a@x.com, me@gmail.com', now), null);
  assert.notEqual(checkGoogleClaims({ ...ok, aud: 'other' }, 'cid', 'me@gmail.com', now), null);
  assert.notEqual(checkGoogleClaims(ok, '', 'me@gmail.com', now), null);
  assert.notEqual(checkGoogleClaims({ ...ok, iss: 'evil.com' }, 'cid', 'me@gmail.com', now), null);
  assert.notEqual(checkGoogleClaims({ ...ok, email_verified: 'false' }, 'cid', 'me@gmail.com', now), null);
  assert.notEqual(checkGoogleClaims({ ...ok, exp: '1' }, 'cid', 'me@gmail.com', now), null);
  assert.notEqual(checkGoogleClaims(ok, 'cid', 'someone@gmail.com', now), null);
  assert.notEqual(checkGoogleClaims(ok, 'cid', '', now), null);
});

test('guestAllowed: pages and non-AI routes open, Gemini routes owner-only', async () => {
  const { guestAllowed } = await import('../web/src/lib/auth.ts');
  for (const p of ['/', '/study/lesson/x', '/api/leetcode', '/api/video']) assert.equal(guestAllowed(p), true, p);
  for (const p of ['/api/ask', '/api/food', '/api/hint', '/api/lesson', '/api/syllabus']) assert.equal(guestAllowed(p), false, p);
});
