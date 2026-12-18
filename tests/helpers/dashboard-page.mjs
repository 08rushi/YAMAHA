import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import babel from 'next/dist/compiled/babel/core.js';

// Execute the server pages through their view boundary. Only inspect the props sent to the UI.
export async function dashboard(h, role) {
  const file = new URL(`../../app/dashboard/${role}/page.tsx`, import.meta.url);
  const { code } = babel.transformSync(readFileSync(file, 'utf8'), {
    filename: 'page.tsx', configFile: false, babelrc: false,
    presets: ['next/dist/compiled/babel/preset-typescript',
      ['next/dist/compiled/babel/preset-react', { runtime: 'automatic' }]],
  });
  const page = new vm.SourceTextModule(code, { context: h.context });
  const stubs = {
    'react/jsx-runtime': { jsx: (_, props) => props },
    '../istDate': { todayInIST: () => '2026-12-17' },
    './overviewMetrics': { loadOwnerOverviewCounts: () => ({}), summarizeOwnerInventory: () => ({}) },
    '../featureAvailability': { loadMessage: () => undefined },
    './StaffOperationalViews': { AccountingManagerDashboard: null, FinanceManagerDashboard: null,
      InventoryManagerDashboard: null, MechanicDashboard: null },
  };
  await page.link(name => {
    if (name === './appointmentSelection') return h.load('@/app/dashboard/user/appointmentSelection');
    if (name.startsWith('@/')) return h.load(name);
    const values = stubs[name] ?? { default: null };
    return new vm.SyntheticModule(Object.keys(values), function () {
      for (const [key, value] of Object.entries(values)) this.setExport(key, value);
    }, { context: h.context });
  });
  await page.evaluate();
  return page.namespace.default;
}
