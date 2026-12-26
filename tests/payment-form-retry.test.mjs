import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { compileDashboard } from './helpers/compile-dashboard.mjs';

const bookingCode = await compileDashboard('user/CustomerActionForm.tsx');
const formCode = await compileDashboard('staff/StaffActionForm.tsx');
const actionCode = await compileDashboard('staff/operational-actions.ts');
const key = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');

// Keep refs across renders of one form. Use real FormData, with synthetic field values.
function mount(kind) {
  let refIndex = 0;
  let resetCount = 0;
  let generatedKeys = 0;
  let fields;
  let previousResult;
  const refs = [];
  const submissions = [];
  const node = (type, props) => ({ type, props });
  const react = {
    startTransition: callback => callback(),
    useActionState: () => [view.state, data => submissions.push(data), view.pending],
    useEffect(callback, [result]) {
      if (previousResult !== result) callback();
      previousResult = result;
    },
    useRef(initial) {
      const index = refIndex++;
      return refs[index] ??= { current: initial };
    },
  };
  const imports = {
    react,
    'react/jsx-runtime': { jsx: node, jsxs: node },
    '../ActionFeedback': { FormFeedback: () => null },
    './UserDashboard.module.css': { __esModule: true, default: {} },
    './StaffDashboard.module.css': { __esModule: true, default: {} },
  };
  const exports = {};
  vm.runInNewContext(kind === 'booking' ? bookingCode : formCode, {
    exports,
    require: id => imports[id],
    FormData: class extends FormData {
      constructor() {
        super();
        for (const [name, value] of Object.entries(fields)) this.set(name, value);
      }
    },
    crypto: { randomUUID: () => key(++generatedKeys) },
  });
  const view = {
    state: {}, pending: false,
    keys: () => submissions.map(data => data.get(kind + '_request_key')),
    resets: () => resetCount,
    generated: () => generatedKeys,
    submit(values = {}, enabled = true) {
      fields = values;
      refIndex = 0;
      const form = exports.default({ [kind + 'Request']: enabled, action() {}, submitLabel: 'Record' });
      form.props.ref.current = { reset() { resetCount++; } };
      form.props.onSubmit({ preventDefault() {} });
      return submissions.at(-1);
    },
  };
  return view;
}

const cases = {
  payment: {
    action: 'recordInvoicePaymentAction', rpc: 'record_invoice_payment_once',
    fields: { invoice_id: key(50), amount: '12.50', payment_date: '2026-12-24', method: 'cash' },
    change: { amount: '13' },
    conflict: { message: 'Payment request key already used with different details' },
  },
  invoice: {
    action: 'createInvoiceAction', rpc: 'issue_numbered_invoice',
    fields: {
      customer_name: 'Fixture', description: 'Test line', invoice_type: 'service',
      issue_date: '2026-12-24', quantity: '1', unit_price: '12.50', tax_rate: '0',
    },
    change: { unit_price: '13' },
    conflict: { code: 'P1010' },
  },
};

test('booking ignores a second submit before pending renders', () => {
  const view = mount('booking');
  view.submit();
  view.submit();
  assert.deepEqual(view.keys(), [key(1)]);
  view.state = { error: 'Request interrupted' };
  view.submit();
  assert.deepEqual(view.keys(), [key(1), key(1)]);
});

for (const kind of [...Object.keys(cases), 'booking']) {
  test(kind + ' form preserves its retry key until a confirmed save', () => {
    const view = mount(kind);
    view.submit();
    view.pending = true;
    view.submit();
    view.pending = false;
    view.state = { error: 'Save could not be confirmed.' };
    view.submit();
    assert.deepEqual(view.keys(), [key(1), key(1)]);
    assert.equal(view.resets(), 0);

    view.state = { message: 'Recorded.' };
    view.submit();
    assert.deepEqual(view.keys(), [key(1), key(1), key(2)]);
    assert.equal(view.resets(), 1);

    // The previous success remains visible until React delivers another result.
    view.submit();
    assert.equal(view.keys().at(-1), key(2));
    assert.equal(view.resets(), 1);
    view.state = {};
    view.submit({}, false);
    assert.equal(view.keys().at(-1), null);
    assert.equal(view.generated(), 2);
  });
}

for (const [kind, spec] of Object.entries(cases)) {
  test(kind + ' passes the original key through the server action after uncertainty and conflict', async () => {
    const calls = [];
    const refreshed = [];
    // Stub only external boundaries. No database or environment credentials are used.
    const replies = [{ data: null }, { error: spec.conflict }, { data: key(90) }, { data: key(91) }];
    const imports = {
      'next/cache': { revalidatePath: path => refreshed.push(path) },
      '@/lib/staff/admin': {
        async requireStaffAdminClient(roles) {
          assert.deepEqual([...roles], ['accounting_manager']);
          return {
            profile: { id: key(40) },
            admin: { rpc(name, args) { calls.push({ name, args }); return replies.shift(); } },
          };
        },
      },
      '@/lib/actions/action-result': { failureResult({ error }) { throw error; } },
      '@/lib/actions/optimistic-update': {},
    };
    const exports = {};
    vm.runInNewContext(actionCode, { exports, require: id => imports[id] });
    const view = mount(kind);
    const action = exports[spec.action];
    const submit = async fields => {
      const data = view.submit(fields);
      view.state = await action(view.state, data);
    };

    const missingKey = view.submit(spec.fields, false);
    assert.equal((await action({}, missingKey)).code, 'validation');
    assert.equal(calls.length, 0);
    await submit(spec.fields);
    assert.equal(view.state.code, 'unavailable');
    await submit({ ...spec.fields, ...spec.change });
    assert.equal(view.state.code, 'conflict');
    assert.deepEqual(refreshed, []);
    await submit(spec.fields);
    assert.ok(view.state.message);
    assert.equal(view.resets(), 0);
    assert.deepEqual(refreshed, ['/dashboard/staff']);
    await submit(spec.fields);
    assert.equal(view.resets(), 1);
    assert.deepEqual(calls.map(c => c.name), Array(4).fill(spec.rpc));
    assert.deepEqual(calls.map(c => c.args.p_request_key), [key(1), key(1), key(1), key(2)]);
    assert.notDeepEqual(calls[1].args, calls[0].args);
    assert.deepEqual(calls[2].args, calls[0].args);
  });
}
