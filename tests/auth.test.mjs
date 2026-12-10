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
