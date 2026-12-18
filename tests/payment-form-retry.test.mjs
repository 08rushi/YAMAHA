import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import vm from 'node:vm';

for (const kind of ['payment', 'invoice']) test(`${kind} form preserves its retry key until a confirmed save`, async () => {
  const require = createRequire(import.meta.url);
  const swc = require('next/dist/build/swc');
  await swc.loadBindings();
  const filename = 'StaffActionForm.tsx';
  const source = readFileSync(new URL('../app/dashboard/staff/StaffActionForm.tsx', import.meta.url), 'utf8');
  const { code } = await swc.transform(source, {
    filename,
    jsc: { parser: { syntax: 'typescript', tsx: true }, transform: { react: { runtime: 'automatic' } } },
    module: { type: 'commonjs' },
  });

  let state = {};
  let pending = false;
  let refIndex = 0;
  let resetCount = 0;
  let generatedKeys = 0;
  const refs = [];
  const submissions = [];
  const node = (type, props) => ({ type, props });
  const react = {
    startTransition: (callback) => callback(),
    useActionState: () => [state, (data) => submissions.push(data.get(kind + '_request_key')), pending],
    useEffect: (callback) => callback(),
    useRef(initial) {
      const index = refIndex++;
      return refs[index] ??= { current: initial };
    },
  };
  const imports = {
    react,
    'react/jsx-runtime': { jsx: node, jsxs: node },
    '../ActionFeedback': { default: () => null },
    './StaffDashboard.module.css': { default: {} },
  };
  const exports = {};
  vm.runInNewContext(code, {
    exports,
    require: (id) => imports[id],
    FormData,
    crypto: { randomUUID: () => `fixture-key-${++generatedKeys}` },
  }, { filename });

  const submit = (enabled = true) => {
    refIndex = 0;
    const form = exports.default({ [kind + 'Request']: enabled, action() {}, submitLabel: 'Record' });
    form.props.ref.current = { reset() { resetCount++; } };
    form.props.onSubmit({ preventDefault() {} });
  };

  // Keep refs across renders to model the same mounted form.
  submit();
  pending = true;
  submit();
  pending = false;
  state = { error: 'Payment could not be confirmed.' };
  submit();
  assert.deepEqual(submissions, ['fixture-key-1', 'fixture-key-1']);
  assert.equal(resetCount, 0);

  state = { message: 'Payment recorded.' };
  submit();
  assert.deepEqual(submissions, ['fixture-key-1', 'fixture-key-1', 'fixture-key-2']);
  assert.equal(resetCount, 1);

  state = {};
  submit(false);
  assert.equal(submissions.at(-1), null);
  assert.equal(generatedKeys, 2);
});
