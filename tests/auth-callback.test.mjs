import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import test from 'node:test';
import vm from 'node:vm';

const origin = 'https://showroom.example';
const fixtureUserId = 'qa-customer';

async function harness(options = {}) {
  const { profile = { role: 'customer', is_active: true }, exchangeError = null,
    user = { id: fixtureUserId }, catalogueRole = null } = options;
  const calls = [];
  const client = {
    auth: {
      async exchangeCodeForSession(code) { calls.push(['exchange', code]); return { error: exchangeError }; },
      async getUser() { calls.push(['getUser']); return { data: { user } }; },
      async signOut() { calls.push(['signOut']); },
    },
    from(table) {
      assert.ok(['user_profiles', 'app_roles'].includes(table));
      return {
        select(fields) { calls.push([table, 'select', fields]); return this; },
        eq(column, value) { calls.push([table, column, value]); return this; },
        async maybeSingle() { return { data: table === 'user_profiles' ? profile : catalogueRole }; },
      };
    },
  };
  const context = vm.createContext({ URL });
  const load = (path) => new vm.SourceTextModule(
    stripTypeScriptTypes(readFileSync(new URL(path, import.meta.url), 'utf8')), { context },
  );
  const entry = load('../app/auth/callback/route.ts');
  const exportsByModule = {
    'next/server': { NextResponse: { redirect: (url) => Response.redirect(url, 307) } },
    '@/lib/supabase/server': { async createSupabaseServerClient() { calls.push(['createClient']); return client; } },
  };
  await entry.link((specifier) => {
    if (specifier === '@/lib/auth/authorization') return load('../lib/auth/routing.ts');
    const exports = exportsByModule[specifier];
    assert.ok(exports, `Unexpected callback import: ${specifier}`);
    return new vm.SyntheticModule(Object.keys(exports), function () {
      for (const [key, value] of Object.entries(exports)) this.setExport(key, value);
    }, { context });
  });
  await entry.evaluate();
  return {
    calls,
    async callback(query = '') {
      const result = await entry.namespace.GET(new Request(`${origin}/auth/callback${query}`));
      assert.equal(result.status, 307);
      return result.headers.get('location');
    },
  };
}

test('a missing code redirects to login without opening an Auth client', async () => {
  const { calls, callback } = await harness();
  assert.equal(await callback(), `${origin}/login?error=callback`);
  assert.deepEqual(calls, []);
});

test('a failed code exchange redirects to login without looking up a profile', async () => {
  const { calls, callback } = await harness({ exchangeError: new Error('Synthetic exchange failure') });
  assert.equal(await callback('?code=qa-code&next=/login/reset'), `${origin}/login?error=callback`);
  assert.deepEqual(calls, [['createClient'], ['exchange', 'qa-code']]);
});

test('the password reset callback routes to the local reset page after a successful exchange', async () => {
  const { calls, callback } = await harness();
  assert.equal(await callback('?code=qa-code&next=/login/reset'), `${origin}/login/reset`);
  assert.deepEqual(calls, [['createClient'], ['exchange', 'qa-code']]);
});

test('a successful exchange with no authenticated user does not look up a profile', async () => {
  const { calls, callback } = await harness({ user: null });
  assert.equal(await callback('?code=qa-code'), `${origin}/login`);
  assert.deepEqual(calls, [['createClient'], ['exchange', 'qa-code'], ['getUser']]);
});

test('active accounts are routed using the authenticated profile role', async () => {
  for (const [role, dashboard] of [['customer', 'user'], ['owner', 'owner'], ['service_advisor', 'staff'], ['custom_role', 'staff']]) {
    const { calls, callback } = await harness({ profile: { role, is_active: true }, catalogueRole: { role_key: role } });
    assert.equal(await callback('?code=qa-code'), `${origin}/dashboard/${dashboard}`);
    assert.ok(calls.some(([table, column, value]) => table === 'user_profiles' && column === 'id' && value === fixtureUserId));
    assert.equal(calls.some(([table, column, value]) => table === 'app_roles' && column === 'role_key' && value === role),
      role === 'custom_role');
  }
});

test('missing, inactive and unrecognized profiles are signed out and returned to login', async () => {
  for (const profile of [null, { role: 'customer', is_active: false }, { role: 'unrecognized', is_active: true }]) {
    const { calls, callback } = await harness({ profile });
    assert.equal(await callback('?code=qa-code'), `${origin}/login?error=account`);
    assert.deepEqual(calls.at(-1), ['signOut']);
  }
});
