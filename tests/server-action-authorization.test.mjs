import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

// The VM flag applies only to this isolated child. Existing node --test commands
// still discover these tests; no package script/dependency/environment edit is needed.
const helper = new URL('./helpers/server-action-authorization.mjs', import.meta.url);
const script = `const {runAuthorizationCases}=await import(${JSON.stringify(helper.href)}); process.stdout.write(JSON.stringify(await runAuthorizationCases()));`;
const results = JSON.parse(execFileSync(process.execPath, [
  '--experimental-vm-modules', '--disable-warning=ExperimentalWarning', '--input-type=module', '-e', script,
], { cwd: fileURLToPath(new URL('../', import.meta.url)), encoding: 'utf8', timeout: 30000 }));

test('authorization harness reports all expected case groups', () => {
  assert.equal(results.length, 190);
  assert.equal(new Set(results.map(result => result.name)).size, results.length);
});
for (const result of results) {
  test(result.name, () => assert.equal(result.error, undefined, result.error));
}
