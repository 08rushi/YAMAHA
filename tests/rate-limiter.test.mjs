import assert from 'node:assert/strict';
import test, { describe, it, beforeEach } from 'node:test';
import {
  checkRateLimit,
  getClientIpFromHeaders,
  maskIdentifier,
  resetRateLimiter,
} from '../lib/security/rateLimiter.ts';

describe('Public Enquiry Rate Limiter & Abuse Protection Suite (Task BE-12)', () => {
  beforeEach(() => {
    resetRateLimiter();
  });

  it('1. Allows requests up to max quota and rejects on excess', () => {
    const key = 'test-ip:1.2.3.4';
    const now = 1000000;
    const options = { windowMs: 60000, max: 3 };

    // Request 1
    const r1 = checkRateLimit(key, options, now);
    assert.equal(r1.allowed, true);
    assert.equal(r1.remaining, 2);

    // Request 2
    const r2 = checkRateLimit(key, options, now + 1000);
    assert.equal(r2.allowed, true);
    assert.equal(r2.remaining, 1);

    // Request 3
    const r3 = checkRateLimit(key, options, now + 2000);
    assert.equal(r3.allowed, true);
    assert.equal(r3.remaining, 0);

    // Request 4: Exceeded!
    const r4 = checkRateLimit(key, options, now + 3000);
    assert.equal(r4.allowed, false);
    assert.equal(r4.remaining, 0);
    assert.ok(r4.retryAfterSeconds > 0);
  });

  it('2. Maintains independent rate limits for different keys', () => {
    const options = { windowMs: 60000, max: 2 };

    // Exhaust client A
    checkRateLimit('client-A', options);
    checkRateLimit('client-A', options);
    const rA3 = checkRateLimit('client-A', options);
    assert.equal(rA3.allowed, false);

    // Client B must still have full quota
    const rB1 = checkRateLimit('client-B', options);
    assert.equal(rB1.allowed, true);
    assert.equal(rB1.remaining, 1);
  });

  it('3. Resets quota when sliding window expires', () => {
    const key = 'expiring-user';
    const windowMs = 5000;
    const now = 1000000;
    const options = { windowMs, max: 2 };

    checkRateLimit(key, options, now);
    checkRateLimit(key, options, now + 1000);

    // Exceeded at now + 2000
    const exceeded = checkRateLimit(key, options, now + 2000);
    assert.equal(exceeded.allowed, false);

    // Fast-forward past windowMs (now + 6000)
    const afterExpiry = checkRateLimit(key, options, now + 6000);
    assert.equal(afterExpiry.allowed, true);
  });

  it('4. Correctly extracts client IP from standard proxy headers', () => {
    // x-forwarded-for with multiple hops
    const headers1 = {
      get(name) {
        if (name.toLowerCase() === 'x-forwarded-for') return '203.0.113.195, 70.41.3.18, 150.172.238.178';
        return null;
      },
    };
    assert.equal(getClientIpFromHeaders(headers1), '203.0.113.195');

    // x-real-ip
    const headers2 = {
      get(name) {
        if (name.toLowerCase() === 'x-real-ip') return '198.51.100.1';
        return null;
      },
    };
    assert.equal(getClientIpFromHeaders(headers2), '198.51.100.1');

    // cf-connecting-ip (Cloudflare)
    const headers3 = {
      get(name) {
        if (name.toLowerCase() === 'cf-connecting-ip') return '103.21.244.2';
        return null;
      },
    };
    assert.equal(getClientIpFromHeaders(headers3), '103.21.244.2');

    // Fallback when headers missing
    const emptyHeaders = { get: () => null };
    assert.equal(getClientIpFromHeaders(emptyHeaders), '127.0.0.1');
  });

  it('5. Obfuscates sensitive identifiers in logs without leaking PII', () => {
    // IPv4 masking
    assert.equal(maskIdentifier('192.168.1.100'), '192.168.***.***');
    assert.equal(maskIdentifier('203.0.113.195'), '203.0.***.***');

    // 10-digit phone masking
    assert.equal(maskIdentifier('9876543210'), '98******10');
    assert.equal(maskIdentifier('8123456789'), '81******89');

    // Empty fallback
    assert.equal(maskIdentifier(''), 'anonymous');
  });
});
