import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import vm from 'node:vm';

function findElement(node, predicate) {
  if (Array.isArray(node)) return node.map((child) => findElement(child, predicate)).find(Boolean);
  if (!node || typeof node !== 'object') return undefined;
  return predicate(node) ? node : findElement(node.props?.children, predicate);
}

test('the public enquiry form sends the hidden field and confirms only a saved enquiry', async () => {
  const require = createRequire(import.meta.url);
  const swc = require('next/dist/build/swc');
  await swc.loadBindings();
  const source = readFileSync(new URL('../app/request/page.tsx', import.meta.url), 'utf8');
  const { code } = await swc.transform(source, {
    filename: 'page.tsx',
    jsc: { parser: { syntax: 'typescript', tsx: true }, transform: { react: { runtime: 'automatic' } } },
    module: { type: 'commonjs' },
  });

  const calls = [];
  const updates = [];
  const element = (type, props) => ({ type, props });
  const imports = {
    react: { useEffect() {}, useState: (initial) => [initial, (value) => updates.push(value)] },
    'react/jsx-runtime': { jsx: element, jsxs: element },
    'next/link': { default: () => null },
    '@/utils/appointmentSlots': { getTodayInIndia: () => '2026-12-16' },
    './page.module.css': { default: {} },
    './actions': { async createPublicRequestAction(payload) {
      calls.push(payload);
      return { success: true, reference: payload.website ? 'REQUEST-RECEIVED' : 'YMH-ABCDEF12' };
    } },
  };
  const exports = {};
  vm.runInNewContext(code, { exports, require: (id) => imports[id], FormData: function (form) { return form.data; } });

  const form = findElement(exports.default(), (node) => node.type === 'form');
  assert.ok(form);
  const honeypot = findElement(form, (node) => node.type === 'input' && node.props.name === 'website');
  assert.equal(honeypot?.props.hidden, true);
  assert.equal(honeypot.props.autoComplete, 'off');

  async function submit(website) {
    updates.length = 0;
    const data = new FormData();
    data.set(honeypot.props.name, website);
    await form.props.onSubmit({ preventDefault() {}, currentTarget: { data } });
    assert.equal(calls.at(-1).website, website);
  }

  await submit('synthetic bot entry');
  assert.ok(updates.includes('We could not save your request right now. Please try again.'));
  assert.ok(!updates.includes('REQUEST-RECEIVED'));
  await submit('');
  assert.ok(updates.includes('YMH-ABCDEF12'));
});
