import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import vm from 'node:vm';
import test from 'node:test';

const input = {
  type: 'Test Ride', name: 'Entered Contact', email: 'entered@example.invalid',
  phone: '9000000001', model: 'Other / not sure', customer_id: 'spoofed-id',
};

async function harness() {
  const state = { profile: null, authFailure: false, writes: [], invalidations: [], ip: '192.0.2.1', logs: [],
    saveResult: { data: { id: '11111111-1111-4111-8111-111111111111', created_at: '2026-12-09T00:00:00Z' }, error: null } };
  const query = {
    insert(payload) { state.writes.push(payload); return query; },
    select() { return query; },
    async single() { return state.saveResult; },
  };
  const stubs = {
    'node:crypto': { randomBytes },
    '@supabase/supabase-js': { createClient() { return { from(table) { assert.equal(table, 'sales_leads'); return query; } }; } },
    'next/cache': { revalidatePath(path) { state.invalidations.push(path); } },
    'next/headers': { async headers() { return new Headers({ 'x-forwarded-for': state.ip }); } },
    '@/utils/appointmentSlots': { isValidServiceDate() { return true; } },
    '@/lib/auth/authorization': {
      async getAuthenticatedProfile() {
        if (state.authFailure) throw new Error('Auth unavailable');
        return state.profile;
      },
    },
  };
  const context = vm.createContext({
    Headers, console: { error(...args) { state.logs.push(args); }, warn() {} },
    process: { env: { NODE_ENV: 'production', NEXT_PUBLIC_SUPABASE_URL: 'https://offline.invalid', SUPABASE_SERVICE_ROLE_KEY: 'offline-key' } },
  });
  const entry = new vm.SourceTextModule(
    stripTypeScriptTypes(readFileSync(new URL('../app/request/actions.ts', import.meta.url), 'utf8')),
    { context },
  );
  const rateLimiter = new vm.SourceTextModule(
    stripTypeScriptTypes(readFileSync(new URL('../lib/security/rateLimiter.ts', import.meta.url), 'utf8')),
    { context, identifier: '@/lib/security/rateLimiter' },
  );
  const actionResult = new vm.SourceTextModule(
    stripTypeScriptTypes(readFileSync(new URL('../lib/actions/action-result.ts', import.meta.url), 'utf8')),
    { context, identifier: '@/lib/actions/action-result' },
  );
  await entry.link((specifier) => {
    if (specifier === rateLimiter.identifier) return rateLimiter;
    if (specifier === actionResult.identifier) return actionResult;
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

test('matching contact details and receipt prefixes do not determine the customer link', async () => {
  const { state, submit } = await harness();
  for (const [index, id] of [null, 'customer-a', 'customer-b'].entries()) {
    state.profile = id && { id, role: 'customer', is_active: true };
    state.saveResult.data.id = `abcd1234-1111-4111-8111-11111111111${index}`;
    const result = await submit(input);
    assert.equal(result.reference, 'YMH-ABCD1234');
  }
  assert.deepEqual(state.writes.map(row => row.customer_id), [undefined, 'customer-a', 'customer-b']);
  assert.deepEqual(state.writes.map(row => row.customer_link_provenance),
    [undefined, 'authenticated_submission', 'authenticated_submission']);
});

test('website enquiries store a recognizable category and return only receipt fields', async () => {
  const { state, submit } = await harness();
  state.profile = { id: 'customer-a', role: 'customer', is_active: true };
  for (const type of ['Test Ride', 'Service Booking', 'Finance Consultation', 'Spare Parts', 'Accessories']) {
    const result = await submit({ ...input, type, date: '2027-01-12', notes: 'Private request' });
    assert.equal(result.success, true, type);
    assert.deepEqual(Object.keys(result).sort(), ['createdAt', 'reference', 'success']);
    assert.equal(result.createdAt, state.saveResult.data.created_at);
    assert.equal(result.reference, 'YMH-11111111');
    const row = state.writes.at(-1);
    assert.equal(row.source, 'website_request_form');
    assert.equal(row.interest, type + ' — ' + input.model);
    assert.equal(row.status, 'new');
    assert.equal(row.customer_id, 'customer-a');
  }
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

test('a database save failure returns a traceable error without logging private row data', async () => {
  const { state, submit } = await harness();
  state.saveResult = { data: null, error: { code: '23514', message: 'Private row contains a phone number' } };
  const result = await submit(input);
  assert.equal(result.success, undefined);
  assert.match(result.referenceId, /^ERR-[A-Z2-9]{8}$/);
  assert.equal(state.invalidations.length, 0);
  assert.equal(state.logs.length, 1);
  assert.equal(state.logs[0][1].referenceId, result.referenceId);
  assert.equal(state.logs[0][1].dbCode, '23514');
  assert.doesNotMatch(JSON.stringify([state.logs, result]), /Private row|9000000001/);
});

test('an incomplete save response never produces an enquiry reference', async () => {
  const { state, submit } = await harness();
  state.saveResult = { data: { id: '11111111-invalid' }, error: null };
  const result = await submit(input);
  assert.equal(result.reference, undefined);
  assert.match(result.error, /could not confirm the save/);
  assert.equal(state.invalidations.length, 0);
  assert.equal(state.logs[0][1].action, 'public_request.confirm');
});

test('the sixth enquiry from the same IP is blocked before storage even with a different phone', async () => {
  const { state, submit } = await harness();
  for (let attempt = 1; attempt <= 6; attempt++) {
    const result = await submit({ ...input, phone: `900000000${attempt}` });
    if (attempt <= 5) assert.equal(result.success, true);
    else assert.match(result.error, /Too many requests/);
  }
  assert.equal(state.writes.length, 5);
  assert.equal(state.invalidations.length, 15);
});

test('the sixth enquiry for the same phone is blocked before storage across distinct IPs', async () => {
  const { state, submit } = await harness();
  for (let attempt = 1; attempt <= 6; attempt++) {
    state.ip = `192.0.2.${attempt}`;
    const result = await submit(input);
    if (attempt <= 5) assert.equal(result.success, true);
    else assert.match(result.error, /Too many requests/);
  }
  assert.equal(state.writes.length, 5);
  assert.equal(state.invalidations.length, 15);
});

test('the enquiry honeypot skips persistence and leaves the legitimate enquiry quota available', async () => {
  const { state, submit } = await harness();
  for (let attempt = 0; attempt < 5; attempt++) {
    assert.equal((await submit({ ...input, website: 'example.invalid' })).reference, 'REQUEST-RECEIVED');
  }
  assert.equal(state.writes.length, 0);
  assert.equal(state.invalidations.length, 0);
  for (let attempt = 0; attempt < 5; attempt++) {
    assert.equal((await submit(input)).success, true);
  }
  assert.equal(state.writes.length, 5);
});
