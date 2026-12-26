// Run only against the disposable Supabase stack created by preview-roles.sh.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { createClient } from '@supabase/supabase-js';

const site = 'http://127.0.0.1:3017';
const api = 'http://127.0.0.1:54321';
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, api);
assert.equal(process.env.NEXT_PUBLIC_SITE_URL, site);
assert.equal(process.env.RUNNER_ENVIRONMENT, 'github-hosted');
const { chromium } = createRequire(process.env.RUNNER_TEMP + '/preview-tools/package.json')('playwright-core');
const admin = createClient(api, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const roles = { user: 'customer', staff: 'service_advisor', owner: 'owner' };
const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const [home, role] of Object.entries(roles)) {
    const email = home + '-' + randomUUID() + '@example.com';
    const password = randomUUID() + 'Aa9!';
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    assert.ifError(error);
    const assigned = await admin.from('user_profiles').update({ role, full_name: 'Preview ' + home })
      .eq('id', data.user.id).select('role').single();
    assert.ifError(assigned.error);
    assert.equal(assigned.data.role, role);
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    try {
      const page = await context.newPage();
      page.setDefaultTimeout(15000);
      const visit = async path => {
        const response = await page.goto(site + path, { waitUntil: 'domcontentloaded' });
        assert.ok(response?.ok(), 'Unexpected HTTP status ' + response?.status());
      };
      const destination = '/dashboard/' + home;
      await visit(destination);
      await page.waitForURL(url => url.pathname === '/login');
      await page.locator('input[name=email]').fill(email);
      await page.locator('input[name=password]').fill(password);
      await page.getByRole('button', { name: 'Sign in securely', exact: true }).click();
      const verifyHome = async () => {
        await page.waitForURL(url => url.pathname === destination);
        await page.getByText(email, { exact: true }).first().waitFor();
        await page.getByRole('button', { name: 'Sign out', exact: true }).first().waitFor();
        assert.equal(new URL(page.url()).pathname, destination);
      };
      await verifyHome();
      await page.reload();
      await verifyHome();
      for (const other of Object.keys(roles)) {
        if (other === home) continue;
        await visit('/dashboard/' + other);
        await verifyHome();
      }
      await page.getByRole('button', { name: 'Sign out', exact: true }).first().click();
      await page.waitForURL(url => url.pathname === '/');
      await visit(destination);
      await page.waitForURL(url => url.pathname === '/login');
      assert.equal(await page.getByText(email, { exact: true }).count(), 0);
      console.log('Passed', role, 'login, reload, both cross-role redirects and post-logout denial');
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
