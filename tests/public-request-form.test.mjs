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

async function mountRequestForm(sendRequest) {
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
    react: { useEffect() {}, useRef: (current) => ({ current }), useState: (initial) => [initial, (value) => updates.push(value)] },
    'react/jsx-runtime': { jsx: element, jsxs: element },
    'next/link': { default: () => null },
    '@/utils/appointmentSlots': { getTodayInIndia: () => '2026-12-16' },
    './page.module.css': { default: {} },
    './actions': { async createPublicRequestAction(payload) {
      calls.push(payload);
      return sendRequest(payload);
    } },
  };
  const exports = {};
  vm.runInNewContext(code, { exports, require: (id) => imports[id], FormData: function (form) { return form.data; } });

  const form = findElement(exports.default(), (node) => node.type === 'form');
  assert.ok(form);
  const honeypot = findElement(form, (node) => node.type === 'input' && node.props.name === 'website');
  function submit(website = '') {
    const data = new FormData();
    data.set(honeypot.props.name, website);
    return form.props.onSubmit({ preventDefault() {}, currentTarget: { data } });
  }
  return { calls, updates, honeypot, submit };
}

test('the public enquiry form sends the hidden field and confirms only a saved enquiry', async () => {
  const { calls, updates, honeypot, submit } = await mountRequestForm(({ website }) => ({
    success: true, reference: website ? 'REQUEST-RECEIVED' : 'YMH-ABCDEF12',
  }));
  assert.equal(honeypot.props.hidden, true);
  assert.equal(honeypot.props.autoComplete, 'off');

  await submit('synthetic bot entry');
  assert.equal(calls[0].website, 'synthetic bot entry');
  assert.ok(updates.includes('We could not save your request right now. Please try again.'));
  assert.ok(!updates.includes('REQUEST-RECEIVED'));
  await submit('');
  assert.equal(calls[1].website, '');
  assert.ok(updates.includes('YMH-ABCDEF12'));
});

test('the public enquiry form ignores an overlapping submit and allows retry after failure', async () => {
  let finishFirst;
  const firstResult = new Promise((resolve) => { finishFirst = resolve; });
  let nextResult = firstResult;
  const { calls, updates, submit } = await mountRequestForm(() => nextResult);
  const firstSubmit = submit();
  const overlappingSubmit = submit();
  assert.equal(calls.length, 1);
  await overlappingSubmit;

  finishFirst({ error: 'Synthetic save failure', referenceId: 'ERR-12345678' });
  await firstSubmit;
  assert.ok(updates.includes('Synthetic save failure Reference ERR-12345678.'));

  nextResult = { success: true, reference: 'YMH-ABCDEF12' };
  await submit();
  assert.equal(calls.length, 2);
  assert.ok(updates.includes('YMH-ABCDEF12'));
});
