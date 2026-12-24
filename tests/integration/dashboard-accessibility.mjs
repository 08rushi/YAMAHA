// Run only against in-memory fixtures. No hosted URL, credentials or network requests.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const tools = createRequire(process.env.RUNNER_TEMP + '/guest-tools/package.json');
const { chromium } = tools('playwright-core');
const { build } = tools('esbuild');
const bundle = await build({
  stdin: {
    resolveDir: process.cwd(), loader: 'tsx',
    contents: `
      import { createRoot } from 'react-dom/client';
      import { useState } from 'react';
      import Advisor from './app/dashboard/staff/ServiceAdvisorView';
      import Sales from './app/dashboard/staff/SalesConsultantView';
      import Customer from './app/dashboard/user/UserDashboardView';
      window.reads = 0;
      window.read = () => new Promise(resolve => {
        window.reads++;
        window.finishRead = resolve;
      });
      function Fixture() {
        const [failure, setFailure] = useState('Read failed');
        window.refresh = async () => setFailure(await window.read());
        const profile = { id: 'fixture', email: 'fixture@example.invalid' };
        const staff = { profile, configured: true, loadError: failure };
        if (window.role === 'advisor') return <Advisor {...staff} appointments={[]} vehicles={[]} />;
        if (window.role === 'sales') return <Sales {...staff} leads={[]} inventory={[]} />;
        return <Customer profile={profile} records={[]} />;
      }
      createRoot(document.getElementById('root')).render(<Fixture />);
    `,
  },
  bundle: true, write: false, outdir: 'out', jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  plugins: [{
    name: 'isolated-dashboard',
    setup(api) {
      api.onResolve({ filter: /^(next\/(navigation|link)|.*\/(actions|garageActions|enquiries))$/ },
        ({ path }) => ({ path, namespace: 'fixture' }));
      api.onLoad({ filter: /.*/, namespace: 'fixture' }, ({ path }) => {
        if (path === 'next/link') return { contents: 'export default "a"' };
        if (path === 'next/navigation') return { contents: 'export const useRouter = () => ({refresh: window.refresh})' };
        if (path === './enquiries') return { contents: 'export const readCustomerEnquiries = () => window.read()' };
        return { contents: 'module.exports = new Proxy({}, {get: () => () => {throw Error("Unexpected write")}})' };
      });
    },
  }],
});
const script = bundle.outputFiles.find(f => f.path.endsWith('.js')).text;
const css = readFileSync('app/globals.css', 'utf8').replace(/@import[^;]+;/g, '') +
  bundle.outputFiles.find(f => f.path.endsWith('.css')).text;
const browser = await chromium.launch({
  channel: 'chrome', headless: false, args: ['--force-renderer-accessibility'],
});
const results = {
  advisor: ['Retry appointments', 'Unable to refresh appointments.', 'Appointments refreshed.'],
  sales: ['Retry sales records', 'Unable to refresh sales records.', 'Sales records refreshed.'],
  customer: ['Try again', 'Unable to load enquiries.', 'No linked enquiries in the last 90 days'],
};
try {
  for (const [role, [label, failed, success]] of Object.entries(results)) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.setDefaultTimeout(6000);
    page.on('pageerror', e => console.error(e.message));
    await page.route('**/*', route => route.abort());
    await page.setContent('<!doctype html><html lang="en"><title>Dashboard check</title><body><div id="root"></div></body></html>');
    await page.addStyleTag({ content: css });
    await page.evaluate(value => { window.role = value; }, role);
    await page.addScriptTag({ content: script });
    const customer = role === 'customer';
    if (customer) {
      await page.getByRole('button', { name: 'My Enquiries' }).click();
      await page.evaluate(() => window.finishRead(null));
    }
    const retry = page.getByRole('button', { name: label, exact: true });
    await retry.focus();
    for (const recovered of [false, true]) {
      await page.keyboard.press('Enter');
      await page.getByRole('button', { name: 'Refreshing…' }).waitFor();
      await page.keyboard.press('Enter');
      assert.equal(await page.evaluate(() => window.reads), Number(customer) + 1 + Number(recovered));
      // Allow the pending live region to be observed before delivering the result.
      await new Promise(resolve => setTimeout(resolve, 600));
      await page.evaluate(result => window.finishRead(result),
        customer ? (recovered ? [] : null) : (recovered ? null : 'Read failed'));
      const message = recovered ? success : failed;
      const status = page.getByRole('status').filter({ hasText: message });
      await status.waitFor({ state: 'attached' });
      assert.equal(await status.count(), 1);
      assert.equal(await status.evaluate(el => el.getAttribute('aria-live') || el.getAttribute('role')), 'status');
      const target = !recovered ? retry : customer ?
        page.getByRole('button', { name: 'Refresh', exact: true }) : page.getByRole('heading', { level: 1 });
      assert.ok(await target.evaluate(el => document.activeElement === el), role + ' lost focus');
      console.log('Focus and status passed', role, message);
      await new Promise(resolve => setTimeout(resolve, 1800));
    }
    await page.close();
  }
} finally {
  await browser.close();
}
