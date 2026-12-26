import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { renderToStaticMarkup } from 'react-dom/server';
import { compileDashboard } from './helpers/compile-dashboard.mjs';

const require = createRequire(import.meta.url);
const exports = {};
runInNewContext(await compileDashboard('../error.tsx'), { exports, require: id => {
  if (id.endsWith('.css')) return { default: {}, __esModule: true };
  if (id === 'next/link') return { default: 'a', __esModule: true };
  return require(id);
} });

test('route failure keeps private error details out of markup and wires retry', () => {
  let calls = 0;
  const tree = exports.default({ error: new Error('private database details'), retry: () => calls++ });
  const html = renderToStaticMarkup(tree);
  assert.doesNotMatch(html, /private database details/);
  assert.match(html, /check its status before submitting/);
  const button = tree.props.children.props.children.find(child => child.type === 'button');
  button.props.onClick();
  assert.equal(calls, 1);
});
