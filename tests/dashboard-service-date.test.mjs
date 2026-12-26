import assert from 'node:assert/strict';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { todayInIST } from '../app/dashboard/istDate.ts';
import { compileDashboard } from './helpers/compile-dashboard.mjs';

const code = await compileDashboard('ServiceDateField.tsx');

function mount() {
  let now = '2026-12-31T18:29:59.900Z';
  class Clock extends Date { constructor() { super(now); } }
  const form = new EventTarget();
  const document = new EventTarget();
  const window = new EventTarget();
  const timers = new Map();
  window.setTimeout = (fn, delay) => { timers.set(fn, delay); return fn; };
  window.clearTimeout = fn => timers.delete(fn);
  const state = [];
  let index;
  const effects = [];
  const react = {
    useId: () => 'date',
    useRef: () => ({ current: { form } }),
    useEffect(fn) { effects.push(fn); },
    useState(initial) {
      const i = index++;
      if (!(i in state)) state[i] = typeof initial === 'function' ? initial() : initial;
      return [state[i], value => { state[i] = value; }];
    },
  };
  const element = (type, props) => ({ type, ...props });
  const imports = {
    react,
    'react/jsx-runtime': { jsx: element, jsxs: element },
    './istDate': { todayInIST: date => todayInIST(date ?? new Clock()) },
  };
  const exports = {};
  runInNewContext(code, { exports, require: id => imports[id], window, document, Date: Clock });
  const render = () => {
    index = 0;
    const [, field, alert] = exports.default({ today: exports.useTodayInIST(), label: 'Service Date' }).children;
    return { field, alert };
  };
  render();
  const cleanups = effects.map(effect => effect());
  const cleanup = () => cleanups.forEach(dispose => dispose());
  return {
    render, timers, cleanup,
    choose(value) { render().field.onChange({ target: { value } }); },
    midnight() { now = '2026-12-31T18:30:00Z'; timers.keys().next().value(); },
    resume(event) {
      now = '2027-01-03T01:00:00Z';
      (event === 'visibilitychange' ? document : window).dispatchEvent(new Event(event));
    },
    reset() { form.dispatchEvent(new Event('reset')); },
  };
}

test('the untouched service date follows India midnight across the year boundary', () => {
  const view = mount();
  assert.equal(view.render().field.value, '2026-12-31');
  assert.deepEqual([...view.timers.values()], [100]);
  view.midnight();
  assert.equal(view.render().field.min, '2027-01-01');
  assert.equal(view.render().field.value, '2027-01-01');
  assert.deepEqual([...view.timers.values()], [86400000]);
  view.cleanup();
});

test('future choices survive midnight and expired choices require confirmation after sleep', () => {
  const view = mount();
  view.choose('2027-01-02');
  view.midnight();
  assert.equal(view.render().field.value, '2027-01-02');
  assert.equal(view.render().field['aria-invalid'], undefined);
  view.resume('visibilitychange');
  const { field, alert } = view.render();
  assert.equal(field.min, '2027-01-03');
  assert.equal(field.value, '2027-01-02');
  assert.equal(field['aria-invalid'], true);
  assert.equal(field['aria-describedby'], alert.id);
  assert.equal(alert.role, 'alert');
  view.reset();
  assert.equal(view.render().field.value, '2027-01-03');
  assert.equal(view.render().alert, false);
  view.cleanup();
});

test('returning to the page reschedules only one timer and unmount removes listeners', () => {
  const view = mount();
  view.resume('focus');
  assert.equal(view.render().field.min, '2027-01-03');
  view.resume('pageshow');
  assert.equal(view.timers.size, 1);
  view.cleanup();
  for (const event of ['pageshow', 'focus', 'visibilitychange']) view.resume(event);
  view.reset();
  assert.equal(view.timers.size, 0);
});
