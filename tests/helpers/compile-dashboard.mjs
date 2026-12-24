import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);

export async function compileDashboard(path) {
  const filename = path.split('/').pop();
  const source = readFileSync(new URL('../../app/dashboard/' + path, import.meta.url), 'utf8');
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
