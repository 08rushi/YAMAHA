import * as invoiceAmounts from '../../app/dashboard/staff/invoiceAmounts.ts';
import { runInNewContext } from 'node:vm';
import * as React from 'react';
import * as runtime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import { compileDashboard } from './compile-dashboard.mjs';

const code = await compileDashboard('staff/StaffOperationalViews.tsx');
const imports = {
  react: React,
  'react/jsx-runtime': runtime,
  'next/link': { __esModule: true, default: 'a' },
  './StaffOperationalViews.module.css': { __esModule: true, default: {} },
  './StaffActionForm': { __esModule: true, default: ({ submitLabel, children }) =>
    React.createElement('div', null, submitLabel, children) },
  './operational-actions': {}, '@/app/login/actions': {}, '../istDate': { todayInIST: () => '2026-12-26' }, './invoiceAmounts': invoiceAmounts,
  '../statusLabels': { statusLabel: value => value },
  '../versionKey': { versionedKey: id => id },
};
const views = {};
runInNewContext(code, { exports: views, require: id => imports[id] });
export const { InventoryManagerDashboard, MechanicDashboard, FinanceManagerDashboard, AccountingManagerDashboard } = views;
