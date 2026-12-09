import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import vm from 'node:vm';
import test from 'node:test';

const input = {
  type: 'Test Ride', name: 'Entered Contact', email: 'entered@example.invalid',
  phone: '9000000001', model: 'Other / not sure', customer_id: 'spoofed-id',
};

async function harness() {
  const state = { profile: null, authFailure: false, writes: [], invalidations: [] };
  const query = {
    insert(payload) { state.writes.push(payload); return query; },
    select() { return query; },
    async single() {
      return { data: { id: '11111111-1111-4111-8111-111111111111', created_at: '2026-12-09T00:00:00Z' }, error: null };
    },
  };
  const stubs = {
    '@supabase/supabase-js': { createClient() { return { from(table) { assert.equal(table, 'sales_leads'); return query; } }; } },
    'next/cache': { revalidatePath(path) { state.invalidations.push(path); } },
    'next/headers': { async headers() { return new Headers(); } },
    '@/lib/security/rateLimiter': {
      checkRateLimit() { return { allowed: true, retryAfterSeconds: 0 }; },
      getClientIpFromHeaders() { return '127.0.0.1'; },
      maskIdentifier() { return 'masked'; },
    },
    '@/utils/appointmentSlots': { isValidServiceDate() { return true; } },
    '@/lib/auth/authorization': {
      async getAuthenticatedProfile() {
        if (state.authFailure) throw new Error('Auth unavailable');
        return state.profile;
      },
    },
  };
  const context = vm.createContext({
    Headers, console: { error() {}, warn() {} },
    process: { env: { NODE_ENV: 'production', NEXT_PUBLIC_SUPABASE_URL: 'https://offline.invalid', SUPABASE_SERVICE_ROLE_KEY: 'offline-key' } },
  });
  const entry = new vm.SourceTextModule(
    stripTypeScriptTypes(readFileSync(new URL('../app/request/actions.ts', import.meta.url), 'utf8')),
    { context },
  );
  await entry.link((specifier) => {
    assert.ok(Object.hasOwn(stubs, specifier), `Unexpected import: ${specifier}`);
    const values = stubs[specifier];
    return new vm.SyntheticModule(Object.keys(values), function () {
      for (const [key, value] of Object.entries(values)) this.setExport(key, value);
    }, { context, identifier: specifier });
  });
  await entry.evaluate();
  return { state, submit: entry.namespace.createPublicRequestAction };
}

test('active signed-in customer is linked by server profile, never by entered contact or spoofed ID', async () => {
  const { state, submit } = await harness();
  state.profile = { id: 'verified-id', role: 'customer', is_active: true };
  const result = await submit(input);
  assert.equal(result.success, true);
  assert.equal(state.writes.length, 1);
  assert.equal(state.writes[0].customer_id, 'verified-id');
  assert.equal(state.writes[0].customer_link_provenance, 'authenticated_submission');
  assert.equal(state.writes[0].email, input.email);
  assert.deepEqual(state.invalidations, ['/dashboard/owner', '/dashboard/staff', '/dashboard/user']);
});

test('anonymous, wrong-role and inactive submissions remain unlinked', async () => {
  const { state, submit } = await harness();
  for (const profile of [null, { id: 'staff-id', role: 'service_advisor', is_active: true },
    { id: 'inactive-id', role: 'customer', is_active: false }]) {
    state.profile = profile;
    const result = await submit(input);
    assert.equal(result.success, true);
    const payload = state.writes.at(-1);
    assert.equal(Object.hasOwn(payload, 'customer_id'), false);
    assert.equal(Object.hasOwn(payload, 'customer_link_provenance'), false);
  }
});

test('an unavailable optional Auth lookup preserves anonymous enquiry submission', async () => {
  const { state, submit } = await harness();
  state.authFailure = true;
  const result = await submit(input);
  assert.equal(result.success, true);
  assert.equal(Object.hasOwn(state.writes[0], 'customer_id'), false);
});
