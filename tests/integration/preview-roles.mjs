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
const model = 'Preview service bike';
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
      // All three users operate on the same appointment through the real UI.
      if (home === 'user') {
        await page.getByRole('button', { name: 'Request Appointment' }).click();
        const form = page.locator('form').filter({ has: page.locator('input[name=model]') });
        await form.locator('input[name=model]').fill(model);
        await form.locator('input[name=phone]').fill('9000000001');
        const visitDate = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
        await form.locator('input[name=service_date]').fill(visitDate);
        await form.getByRole('button', { name: 'Submit Service Request' }).click();
        await page.getByText(/Your service request has been submitted/).first().waitFor();
      } else if (home === 'staff') {
        await page.getByRole('button', { name: /All Scheduled Jobs/ }).click();
        const row = page.getByRole('row').filter({ hasText: model });
        await row.getByRole('button', { name: /Update Job/ }).click();
        await page.locator('#service-status-select').selectOption('confirmed');
        await page.getByRole('button', { name: 'Save Status & Notes' }).click();
        await page.getByText(/Service appointment updated/).first().waitFor();
      } else {
        await page.getByRole('button', { name: /Service operations/ }).click();
        const row = page.getByRole('row').filter({ hasText: model });
        assert.equal(await row.locator('select[name=status]').inputValue(), 'confirmed');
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
