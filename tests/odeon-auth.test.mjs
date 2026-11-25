import assert from 'node:assert/strict';
import test from 'node:test';
import {
  checkOdeonRateLimit,
  isOdeonPathBoundary,
} from '../src/lib/odeon-auth.ts';

test('checkOdeonRateLimit fails closed when D1 binding is missing', async () => {
  const res = await checkOdeonRateLimit(undefined, '203.0.113.10');
  assert.equal(res.allowed, false);
  assert.equal(res.unavailable, true);
});

test('checkOdeonRateLimit fails closed when D1 query/table throws', async () => {
  const brokenDb = {
    prepare() {
      return {
        bind() { return this; },
        async run() { throw new Error('no such table or D1 unavailable'); },
        async first() { throw new Error('no such table or D1 unavailable'); },
      };
    },
  };
  const res = await checkOdeonRateLimit(brokenDb, '203.0.113.11');
  assert.equal(res.allowed, false);
  assert.equal(res.unavailable, true);
});

test('isOdeonPathBoundary enforces strict /odeon boundary and blocks traversal', () => {
  assert.equal(isOdeonPathBoundary('/odeon'), true);
  assert.equal(isOdeonPathBoundary('/odeon/'), true);
  assert.equal(isOdeonPathBoundary('/odeon/data.json'), true);

  assert.equal(isOdeonPathBoundary('/odeon-other/'), false);
  assert.equal(isOdeonPathBoundary('/blog/'), false);
  assert.equal(isOdeonPathBoundary('/odeon/../blog/'), false);
  assert.equal(isOdeonPathBoundary('/odeon/%2e%2e/blog/'), false);
  assert.equal(isOdeonPathBoundary('/odeon/%5cfoo'), false);
});
