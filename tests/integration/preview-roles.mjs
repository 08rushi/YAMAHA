// Run only against the disposable Supabase stack created by preview-roles.sh.
import { dispatch } from '../../scripts/notice-mail.mjs';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { createClient } from '@supabase/supabase-js';

const site = 'http://127.0.0.1:3017';
const api = 'http://127.0.0.1:54321';
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, api);
assert.equal(process.env.NEXT_PUBLIC_SITE_URL, site);
assert.equal(process.env.YAMAHA_DISPOSABLE_PREVIEW, '1');
const tools = createRequire(process.env.PLAYWRIGHT_TOOLS || process.env.RUNNER_TEMP + '/preview-tools/package.json');
const { chromium } = tools('playwright-core');
const admin = createClient(api, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const roles = { user: 'customer', staff: 'service_advisor', owner: 'owner' };
let customerAccount;
const model = 'Preview service bike';
const browser = await chromium.launch(process.env.CHROMIUM_PATH
  ? { executablePath: process.env.CHROMIUM_PATH }
  : { channel: 'chrome' });
try {
  for (const role of [...Object.values(roles),'store_inventory_manager','mechanic','accounting_manager','sales_consultant','finance_manager']) {
    const home = role === 'owner' ? 'owner' : role === 'customer' ? 'user' : 'staff';
    console.log('Starting',role);
    const identity = 'Preview ' + role.replaceAll('_',' ');
    const email = home + '-' + randomUUID() + '@example.com';
    const password = randomUUID() + 'Aa9!';
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    assert.ifError(error);
    const assigned = await admin.from('user_profiles').update({ role, full_name: identity })
      .eq('id', data.user.id).select('role').single();
    assert.ifError(assigned.error);
    assert.equal(assigned.data.role, role);
    if (role === 'customer') customerAccount = { id:data.user.id,email,password };
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    try {
      const page = await context.newPage();
      page.on('pageerror', error => console.log('Browser issue',error.name));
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
        const operational = ['store_inventory_manager','mechanic','accounting_manager','finance_manager'].includes(role);
        await page.getByText(operational ? identity : email, { exact: true }).first().waitFor();
        if (operational) await page.getByRole('heading',{level:1,name:{
          mechanic:'My Workshop',store_inventory_manager:'Inventory Control',accounting_manager:'Accounts & Billing',finance_manager:'Finance Desk',
        }[role]}).waitFor();
        await page.getByRole('button', { name: 'Sign out', exact: true }).first().waitFor();
        assert.equal(new URL(page.url()).pathname, destination);
      };
      await verifyHome();
      await page.reload();
      await verifyHome();
      await page.setViewportSize({ width: 390, height: 844 });
      await verifyHome();
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        role + ' dashboard overflows the mobile viewport');
      await page.setViewportSize({ width: 1440, height: 900 });
      for (const other of Object.keys(roles)) {
        if (other === home) continue;
        await visit('/dashboard/' + other);
        await verifyHome();
      }
      const click = name => page.getByRole('button',{name,exact:true}).click();
      const visible = text => page.getByText(text).first().waitFor();
      const fill = (name,value) => page.locator('input[name='+name+']').fill(value);
      const billing = '/dashboard/staff/billing';
      const records = '/dashboard/staff/records';
      for (const [target,allowed] of [[billing,'accounting_manager'],[records,'store_inventory_manager'],['/dashboard/user/notifications','customer'],['/dashboard/staff/follow-ups','sales_consultant']]) {
        if (role === allowed) continue;
        await visit(target);
        await verifyHome();
      }
      const analytics = '/dashboard/owner/analytics';
      await visit(analytics);
      if (role === 'owner') {
        await visible('Business analytics');
        await visible('Daily activity');
        await visible('Staff activity');
        const response = await context.request.get(site+analytics+'/export?period=day');
        assert.equal(response.status(),200);
        assert.equal(response.headers()['cache-control'].includes('no-store'),true);
        assert.match(await response.text(),/^Date \(IST\),Invoiced/);
        await visit(destination);
        console.log('Passed owner analytics and daily CSV download');
      } else {
        await verifyHome();
        const denied = await context.request.get(site+analytics+'/export?period=day',{maxRedirects:0});
        assert.ok([303,307,308].includes(denied.status()));
      }
      // One appointment passes through the customer, advisor, owner, workshop and accounts.
      if (home === 'user') {
        await visit('/dashboard/user/notifications');
        for (const name of ['bookings','reminders','sales']) {
          const box=page.locator('input[type=checkbox][name='+name+']');
          assert.equal(await box.isChecked(),false);
          await box.check();
        }
        await click('Save email preferences');
        await visible('Email preferences saved.');
        await page.reload();
        assert.ok(await page.locator('input[name=bookings]').isChecked());
        await visit(destination);
        await page.getByRole('button', { name: 'Request Appointment' }).click();
        const form = page.locator('form').filter({ has: page.locator('input[name=model]') });
        await form.locator('input[name=model]').fill(model);
        await form.locator('input[name=phone]').fill('9000000001');
        const visitDate = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
        await form.locator('input[name=service_date]').fill(visitDate);
        await form.getByRole('button', { name: 'Submit Service Request' }).click();
        await page.getByText(/Your service request has been submitted/).first().waitFor();
        let delivered=false;
        const relay = async (_,options)=>{
          const payload=JSON.parse(options.body);
          if(payload.to!==customerAccount.email || !payload.text.includes('requested')) return {status:400};
          delivered=true;
          console.log('Verified synthetic recipient and booking update');
          return {ok:true};
        };
        assert.equal(await dispatch(admin,'https://example.invalid','fixture',relay),1);
        assert.equal(delivered,true);
        assert.equal(await dispatch(admin,'https://example.invalid','fixture',relay),0);
      } else if (role==='sales_consultant') {
        const lead=await admin.from('sales_leads').insert({
          customer_name:'Preview customer',phone:'9000000001',interest:'Fixture',
          customer_id:customerAccount.id,customer_link_provenance:'authenticated_submission',assigned_to:data.user.id,
        }).select('id').single();
        assert.ifError(lead.error);
        await visit('/dashboard/staff/follow-ups?lead='+lead.data.id);
        await fill('due',new Date(Date.now()+86400000).toISOString().slice(0,16));
        await click('Schedule follow-up');
        await visible('Follow-up scheduled.');
        await click('Cancel follow-up');
        await visible('Follow-up cancelled.');
        await visit(destination);
        console.log('Passed linked sales scheduling and cancellation');
      } else if (role === 'service_advisor') {
        await page.getByRole('button', { name: /All Scheduled Jobs/ }).click();
        const row = page.getByRole('row').filter({ hasText: model });
        await row.getByRole('button', { name: /Update Job/ }).click();
        await page.locator('#service-status-select').selectOption('confirmed');
        await page.getByRole('button', { name: 'Save Status & Notes' }).click();
        await page.getByText(/Service appointment updated/).first().waitFor();
      } else if (role === 'owner') {
        await page.getByRole('button', { name: /Service operations/ }).click();
        const row = page.getByRole('row').filter({ hasText: model });
        assert.equal(await row.locator('select[name=status]').inputValue(), 'confirmed');
        await row.locator('select[name=status]').selectOption('in_progress');
        await row.getByRole('button',{name:'Update',exact:true}).click();
        await visible(/Appointment status updated/);
      } else if (role === 'store_inventory_manager') {
        await fill('part_code','FILTER-1');
        await fill('name','Preview filter');
        await fill('unit_price','40');
        await fill('stock_quantity','5');
        await click('Add spare part');
        await visible(/Spare part added/);
        await visit(records);
        await visible('FILTER-1');
        await visible('Opening');
        await visit(destination);
      } else if (role === 'mechanic') {
        await page.setViewportSize({width:390,height:844});
        await click('Claim job');
        await page.locator('select[name=operation]').waitFor();
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
        await page.locator('form').filter({has:page.locator('select[name=operation]')}).locator('input[name=quantity]').fill('3');
        await click('Update reservation');
        await visible(/Reserved · Preview filter × 3/);
        await click('Issue part');
        await visible(/Issued · Preview filter × 1/);
        await fill('description','Fitting');
        await fill('rate','60');
        await click('Record labour');
        await visible(/Fitting ·/);
        await page.locator('select[name=status]').selectOption('completed');
        await click('Save job progress');
        await visible(/No active job cards/);
        const stock = await admin.from('spare_parts').select('stock_quantity,reserved_quantity').eq('part_code','FILTER-1').single();
        assert.deepEqual(stock.data,{stock_quantity:4,reserved_quantity:0});
        const history = await admin.from('customer_records').select('id').eq('record_type','service_history');
        assert.equal(history.data?.length,1);
      } else if (role === 'finance_manager') {
        const newApplication = page.locator('form').filter({ has: page.getByRole('button', { name: 'Create application', exact: true }) });
        await newApplication.getByLabel('Customer name').fill('Preview finance customer');
        await newApplication.getByLabel('Phone').fill('9000000000');
        await newApplication.getByLabel('Vehicle model').fill(model);
        await newApplication.getByLabel('Requested amount').fill('100000');
        await newApplication.getByLabel('Down payment').fill('25000');
        await click('Create application');
        await visible('Finance application created.');

        const application = page.locator('article').filter({ hasText: 'Preview finance customer' });
        await application.getByLabel('Application status').selectOption('under_review');
        await application.getByLabel('Notes').fill('Preview lender follow-up');
        await application.getByRole('button', { name: 'Update application', exact: true }).click();
        await visible('Finance application updated.');
        await page.reload();
        await verifyHome();
        assert.equal(await application.getByLabel('Application status').inputValue(), 'under_review');
        assert.equal(await application.getByLabel('Notes').inputValue(), 'Preview lender follow-up');
        console.log('Passed signed-in finance application, status and note persistence');
      } else if (role === 'accounting_manager') {
        await visit(billing);
        await page.locator('summary').filter({hasText:model}).click();
        const job = page.locator('form').filter({has:page.locator('input[name=job_id]')});
        for (const tax of await job.locator('input[name=line_tax]').all()) await tax.fill('10');
        await job.getByRole('button',{name:'Issue itemized invoice'}).click();
        await visible('Gross ₹110.00');
        await page.getByText('Credit unpaid balance').click();
        await page.locator('input[name=amount]:visible').fill('10');
        await page.locator('input[name=detail]:visible').fill('Preview allowance');
        await click('Post credit note');
        await visible('Due ₹100.00');
        await visit(destination);
        await fill('amount','100');
        await click('Record payment');
        await page.locator('article').filter({hasText:'Preview customer'}).getByText(/Balance\s*₹0\.00/).first().waitFor();
        const appointment = await admin.from('service_appointments').select('id').eq('customer_id',customerAccount.id).single();
        assert.ifError(appointment.error);
        await page.locator('summary').filter({hasText:'Customer access · Private'}).click();
        await fill('account',customerAccount.id);
        await fill('visit',appointment.data.id);
        await fill('evidence','PREVIEW-REVIEW');
        await page.locator('input[name=confirmed]:visible').check();
        await click('Verify account');
        await page.locator('summary').filter({hasText:'Verified, private'}).click();
        const release = page.locator('form').filter({has:page.locator('input[value=release]')});
        await release.locator('input[name=confirmed]').check();
        await click('Release to customer');
        await visible(/Customer access · Released/);
        await visit(billing);
        await page.locator('summary').filter({hasText:'Awaiting reconciliation'}).click();
        await page.locator('input[name=amount]:visible').fill('100');
        await page.locator('input[name=detail]:visible').fill('PREVIEW-001');
        await click('Match payment');
        await visible(/Matched to PREVIEW-001/);
        const metrics = page.locator('article').filter({hasText:'Reconciled'}).filter({hasNot:page.locator('details')});
        await metrics.getByText('₹100.00',{exact:true}).waitFor();
        console.log('Passed itemized workshop invoice, credit, collection, release and reconciliation');
        await page.getByText('Create a manual itemized invoice').click();
        await fill('customer_name','Counter fixture');
        await click('Add item');
        for (const [i,label] of ['Goods','Fitting'].entries()) {
          await page.locator('input[name=line_description]').nth(i).fill(label);
          await page.locator('input[name=line_price]').nth(i).fill('10');
          await page.locator('input[name=line_tax]').nth(i).fill(String(i*10));
        }
        await click('Issue itemized invoice');
        await visible('Gross ₹21.00');
        await visit(destination);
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
  const customer = await browser.newPage();
  await customer.goto(site+'/dashboard/user');
  await customer.locator('input[name=email]').fill(customerAccount.email);
  await customer.locator('input[name=password]').fill(customerAccount.password);
  await customer.getByRole('button',{name:'Sign in securely'}).click();
  await customer.getByRole('button',{name:/Service History \(1\)/}).click();
  await customer.getByText('Workshop service completed',{exact:true}).first().waitFor();
  await customer.getByRole('button',{name:/Invoices \(1\)/}).click();
  await customer.getByText('Credits ₹10.00',{exact:true}).waitFor();
  await customer.getByText('Outstanding ₹0.00',{exact:true}).waitFor();
  assert.doesNotMatch(await customer.locator('body').innerText(),/PREVIEW-001|PREVIEW-REVIEW|Counter fixture|Preview allowance/);
  console.log('Passed customer completion, released balance and private accounting data isolation');
} finally {
  await browser.close();
}
