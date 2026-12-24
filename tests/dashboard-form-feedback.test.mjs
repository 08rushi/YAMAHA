import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as results from '../app/dashboard/actionResult.ts';

const require = createRequire(import.meta.url);
const source = readFileSync(new URL('../app/dashboard/ActionFeedback.tsx', import.meta.url), 'utf8');
const filename = 'ActionFeedback.tsx';

async function compile() {
  // A partial checkout can use the offline TypeScript compiler without Next.js.
  let swc;
  try {
    swc = require('next/dist/build/swc');
  } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND') throw error;
    const ts = require('typescript');
    return ts.transpileModule(source, {
      fileName: filename,
      compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText;
  }
  await swc.loadBindings();
  return (await swc.transform(source, {
    filename,
    jsc: { parser: { syntax: 'typescript', tsx: true }, transform: { react: { runtime: 'automatic' } } },
    module: { type: 'commonjs' },
  })).code;
}

const imports = {
  react: require('react'),
  'react/jsx-runtime': require('react/jsx-runtime'),
  'next/navigation': { useRouter: () => ({}) },
  './actionResult': results,
  './ActionFeedback.module.css': { __esModule: true, default: {} },
};
const exports = {};
runInNewContext(await compile(), { exports, require: id => imports[id] }, { filename });

function render(state, pending = false) {
  return renderToStaticMarkup(createElement(exports.FormFeedback, {
    state, pending, submitLabel: 'Save contact', classNames: {},
  }));
}

const conflict = { error: 'Stock changed', code: 'conflict', referenceId: 'REF-42' };

test('idle forms have an empty polite region and no alert', () => {
  assert.equal(render({}), '<div role="status" aria-atomic="true"></div>');
});

test('pending submissions hide stale results and their controls', () => {
  for (const previous of [conflict, { message: 'Saved previously' }]) {
    const html = render(previous, true);
    assert.match(html, /role="status".*Save contact: Saving…/);
    assert.doesNotMatch(html, /Stock changed|REF-42|Reload latest|Saved previously|role="alert"/);
  }
});

test('a settled conflict has a separate alert, reference and reload option', () => {
  const html = render({ ...conflict, message: 'Ignore this' });
  assert.match(html, /role="status"[^>]*><\/div><p role="alert">Stock changed/);
  assert.match(html, /REF-42/);
  assert.match(html, /Reload latest/);
  assert.doesNotMatch(html, /Ignore this/);
});

test('permission errors do not offer conflict recovery', () => {
  const html = render({ error: 'Access denied', code: 'forbidden' });
  assert.match(html, /role="alert">Access denied/);
  assert.doesNotMatch(html, /Reload latest/);
});

test('confirmed saves announce success once without showing a reference', () => {
  const html = render({ message: 'Contact saved', referenceId: 'REF-42' });
  assert.match(html, /role="status"[^>]*><p>Contact saved<\/p><\/div>/);
  assert.doesNotMatch(html, /REF-42|role="alert"/);
});
