import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { randomBytes } from 'node:crypto';
import vm from 'node:vm';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const customerId = '11111111-1111-4111-8111-111111111111';
const row = {
  id: customerId, full_name: 'A Customer', email: 'a@example.invalid', phone: null,
  is_active: true, created_at: '2026-12-01T00:00:00Z', internal_note: 'never return',
};
const activityRow = {
  event_id: '22222222-2222-4222-8222-222222222222', event_kind: 'record',
  event_at: '2026-12-01T00:00:00+00:00', provenance: 'linked_request',
  record_type: 'service_request', title: 'Service Request',
  appointment_id: '33333333-3333-4333-8333-333333333333', model: 'Test model',
  service_date: '2026-12-02', service_slot: '10:00-11:00', status: 'requested',
  source: 'customer_portal', notes: 'never return', phone: 'never return',
};
const leadRow = {
  ...activityRow, event_kind: 'lead', provenance: 'authenticated_submission',
  record_type: null, title: 'Test Ride — Test Model', appointment_id: null,
  model: null, service_date: null, service_slot: null, status: 'new',
  source: 'website_request_form',
};

async function harness() {
  const state = {
    profile: null, clients: 0, rpcs: [], detailFilters: [],
    rpcResult: { data: { items: [row], totalCount: 1 }, error: null },
    activityResult: { data: [activityRow], error: null },
    detailResult: { data: row, error: null }, logs: [],
  };
  const admin = {
    async rpc(name, params) {
      state.rpcs.push({ name, params });
      return name === 'owner_customer_activity' ? state.activityResult : state.rpcResult;
    },
    from(table) {
      assert.equal(table, 'user_profiles');
      const query = {
        select(fields) { state.detailFields = fields; return query; },
        eq(key, value) { state.detailFilters.push([key, value]); return query; },
        async maybeSingle() { return state.detailResult; },
      };
      return query;
    },
  };
  const context = vm.createContext({
    console: { error: (...args) => state.logs.push(args), warn: (...args) => state.logs.push(args) },
    process: { env: { NEXT_PUBLIC_SUPABASE_URL: 'https://offline.invalid', SUPABASE_SERVICE_ROLE_KEY: 'offline-key' } },
    Error, TypeError,
  });
  const stubs = {
    'server-only': {},
    'node:crypto': { randomBytes },
    '@/lib/auth/authorization': { getAuthenticatedProfile: async () => state.profile },
    '@supabase/supabase-js': { createClient() { state.clients++; return admin; } },
  };
  const cache = new Map();
  function load(specifier) {
    if (cache.has(specifier)) return cache.get(specifier);
    let module;
    if (Object.hasOwn(stubs, specifier)) {
      const values = stubs[specifier];
      module = new vm.SyntheticModule(Object.keys(values), function () {
        for (const [key, value] of Object.entries(values)) this.setExport(key, value);
      }, { context, identifier: specifier });
    } else {
      assert.ok(specifier.startsWith('@/'), `Unexpected import: ${specifier}`);
      const path = new URL(`${specifier.slice(2)}.ts`, root);
      module = new vm.SourceTextModule(stripTypeScriptTypes(readFileSync(path, 'utf8')), {
        context, identifier: path.href,
      });
    }
    cache.set(specifier, module);
    return module;
  }
  const entry = new vm.SourceTextModule(
    "export { searchOwnerCustomersAction, getOwnerCustomerProfileAction, getOwnerCustomerActivityAction } from '@/app/dashboard/owner/customer-actions';",
    { context },
  );
  await entry.link(load);
  await entry.evaluate();
  return { state, actions: entry.namespace };
}

test('both reads deny missing, wrong-role and inactive profiles before creating a service client', async () => {
  const { state, actions } = await harness();
  for (const profile of [null, { role: 'customer', is_active: true }, { role: 'owner', is_active: false }]) {
    state.profile = profile;
    assert.equal((await actions.searchOwnerCustomersAction({ query: '', page: 1 })).code, 'forbidden');
    assert.equal((await actions.getOwnerCustomerProfileAction(customerId)).code, 'forbidden');
    assert.equal(state.clients, 0);
    assert.equal(state.rpcs.length, 0);
  }
});

test('search trims input, sends bounded parameters, and returns exact count metadata and only six fields', async () => {
  const { state, actions } = await harness();
  state.profile = { role: 'owner', is_active: true };
  const result = await actions.searchOwnerCustomersAction({ query: '  A%_*,()\\"  ', page: 1 });
  assert.equal(state.rpcs.length, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(state.rpcs[0])), {
    name: 'owner_search_customers', params: { p_query: 'A%_*,()\\"', p_page: 1 },
  });
  assert.equal(result.totalCount, 1);
  assert.equal(result.pageSize, 25);
  assert.equal(result.hasNextPage, false);
  assert.deepEqual(Object.keys(result.items[0]).sort(), ['created_at', 'email', 'full_name', 'id', 'is_active', 'phone']);
});

test('search handles later and empty pages without an unbounded response', async () => {
  const { state, actions } = await harness();
  state.profile = { role: 'owner', is_active: true };
  state.rpcResult = { data: { items: Array.from({ length: 25 }, () => row), totalCount: 51 }, error: null };
  const second = await actions.searchOwnerCustomersAction({ query: '', page: 2 });
  assert.equal(second.items.length, 25);
  assert.equal(second.hasNextPage, true);
  assert.equal(second.hasPrevPage, true);
  state.rpcResult = { data: { items: [], totalCount: 51 }, error: null };
  const empty = await actions.searchOwnerCustomersAction({ query: '', page: 4 });
  assert.equal(empty.error, undefined);
  assert.equal(empty.items.length, 0);
  assert.equal(empty.hasNextPage, false);
});

test('invalid search input never reaches the RPC', async () => {
  const { state, actions } = await harness();
  state.profile = { role: 'owner', is_active: true };
  for (const input of [null, { query: 42, page: 1 }, { query: '', page: 0 },
    { query: '', page: 1.5 }, { query: '', page: Number.MAX_SAFE_INTEGER },
    { query: 'x'.repeat(81), page: 1 }]) {
    const result = await actions.searchOwnerCustomersAction(input);
    assert.equal(result.code, 'validation');
    assert.deepEqual(Array.from(result.items), []);
  }
  assert.equal(state.rpcs.length, 0);
});

test('profile lookup filters ID and customer role and returns only approved fields', async () => {
  const { state, actions } = await harness();
  state.profile = { role: 'owner', is_active: true };
  const result = await actions.getOwnerCustomerProfileAction(customerId);
  assert.deepEqual(JSON.parse(JSON.stringify(state.detailFilters)), [['id', customerId], ['role', 'customer']]);
  assert.equal(state.detailFields, 'id,full_name,email,phone,is_active,created_at');
  assert.deepEqual(Object.keys(result.customer).sort(), ['created_at', 'email', 'full_name', 'id', 'is_active', 'phone']);
  state.detailResult = { data: null, error: null };
  assert.equal((await actions.getOwnerCustomerProfileAction(customerId)).code, 'not_found');
  assert.equal((await actions.getOwnerCustomerProfileAction('not-a-uuid')).code, 'validation');
});

test('database failure and malformed response return safe unavailable results', async () => {
  const { state, actions } = await harness();
  state.profile = { role: 'owner', is_active: true };
  state.rpcResult = { data: null, error: { code: 'PGRST000', message: 'private customer data' } };
  const failed = await actions.searchOwnerCustomersAction({ query: 'private', page: 1 });
  assert.equal(failed.code, 'unavailable');
  assert.equal(failed.items.length, 0);
  assert.doesNotMatch(JSON.stringify({ failed, logs: state.logs }), /private customer data|private'/);
  state.rpcResult = { data: { items: Array.from({ length: 26 }, () => row), totalCount: 26 }, error: null };
  assert.equal((await actions.searchOwnerCustomersAction({ query: '', page: 1 })).code, 'unavailable');
});

test('activity denies missing, wrong-role and inactive callers before creating a service client', async () => {
  const { state, actions } = await harness();
  for (const profile of [null, { role: 'customer', is_active: true }, { role: 'owner', is_active: false }]) {
    state.profile = profile;
    assert.equal((await actions.getOwnerCustomerActivityAction({ customerId })).code, 'forbidden');
    assert.equal(state.clients, 0);
    assert.equal(state.rpcs.length, 0);
  }
});

test('activity validates customer and cursor, filters customer role, and returns only safe fields', async () => {
  const { state, actions } = await harness();
  state.profile = { role: 'owner', is_active: true };
  for (const input of [null, { customerId: 'bad' },
    { customerId, cursor: { at: 'bad', kind: 'record', id: activityRow.event_id } },
    { customerId, cursor: { at: activityRow.event_at, kind: 'other', id: activityRow.event_id } },
    { customerId, cursor: { at: activityRow.event_at, kind: 'record', id: 'bad' } }]) {
    assert.equal((await actions.getOwnerCustomerActivityAction(input)).code, 'validation');
  }
  assert.equal(state.rpcs.length, 0);
  const result = await actions.getOwnerCustomerActivityAction({ customerId });
  assert.deepEqual(JSON.parse(JSON.stringify(state.detailFilters)), [['id', customerId], ['role', 'customer']]);
  assert.equal(state.detailFields, 'id');
  assert.equal(state.rpcs[0].name, 'owner_customer_activity');
  assert.deepEqual(JSON.parse(JSON.stringify(state.rpcs[0].params)), {
    p_customer_id: customerId, p_before_at: null, p_before_kind: null, p_before_id: null,
  });
  assert.equal(result.pageSize, 25);
  assert.equal(result.nextCursor, null);
  assert.deepEqual(Object.keys(result.items[0]).sort(),
    ['event_id', 'event_kind', 'event_at', 'provenance', 'record_type', 'title',
      'appointment_id', 'model', 'service_date', 'service_slot', 'status', 'source'].sort());
  assert.doesNotMatch(JSON.stringify(result), /notes|phone|email/);
});

test('activity returns a stable 25-row cursor and handles missing customers', async () => {
  const { state, actions } = await harness();
  state.profile = { role: 'owner', is_active: true };
  state.activityResult = { data: Array.from({ length: 26 }, () => activityRow), error: null };
  const first = await actions.getOwnerCustomerActivityAction({ customerId });
  assert.equal(first.items.length, 25);
  assert.deepEqual(JSON.parse(JSON.stringify(first.nextCursor)), {
    at: activityRow.event_at, kind: activityRow.event_kind, id: activityRow.event_id,
  });
  await actions.getOwnerCustomerActivityAction({ customerId, cursor: first.nextCursor });
  assert.deepEqual(JSON.parse(JSON.stringify(state.rpcs[1].params)), {
    p_customer_id: customerId, p_before_at: activityRow.event_at,
    p_before_kind: activityRow.event_kind, p_before_id: activityRow.event_id,
  });
  state.detailResult = { data: null, error: null };
  const missing = await actions.getOwnerCustomerActivityAction({ customerId });
  assert.equal(missing.code, 'not_found');
  assert.equal(missing.items.length, 0);
  assert.equal(state.rpcs.length, 2);
});

test('activity treats SQL errors and malformed results as safe unavailable responses', async () => {
  const { state, actions } = await harness();
  state.profile = { role: 'owner', is_active: true };
  state.activityResult = { data: null, error: { code: 'PGRST000', message: 'private notes' } };
  const failed = await actions.getOwnerCustomerActivityAction({ customerId });
  assert.equal(failed.code, 'unavailable');
  assert.equal(failed.items.length, 0);
  assert.doesNotMatch(JSON.stringify({ failed, logs: state.logs }), /private notes/);
  state.activityResult = { data: Array.from({ length: 27 }, () => activityRow), error: null };
  assert.equal((await actions.getOwnerCustomerActivityAction({ customerId })).code, 'unavailable');
});

test('verified lead events keep the existing safe activity shape and support lead cursors', async () => {
  const { state, actions } = await harness();
  state.profile = { role: 'owner', is_active: true };
  state.activityResult = { data: [leadRow], error: null };
  const result = await actions.getOwnerCustomerActivityAction({ customerId });
  assert.equal(result.items[0].event_kind, 'lead');
  assert.equal(result.items[0].provenance, 'authenticated_submission');
  assert.deepEqual(Object.keys(result.items[0]).sort(),
    ['event_id', 'event_kind', 'event_at', 'provenance', 'record_type', 'title',
      'appointment_id', 'model', 'service_date', 'service_slot', 'status', 'source'].sort());
  assert.doesNotMatch(JSON.stringify(result), /notes|phone|email/);
  await actions.getOwnerCustomerActivityAction({ customerId, cursor: {
    at: leadRow.event_at, kind: 'lead', id: leadRow.event_id,
  } });
  assert.equal(state.rpcs[1].params.p_before_kind, 'lead');
});
