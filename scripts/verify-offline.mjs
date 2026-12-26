import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Verification only: do not deploy this credential-free build.
const cwd = fileURLToPath(new URL('../', import.meta.url));
const env = {
  ...process.env,
  NEXT_PUBLIC_APP_ENV: '',
  NEXT_PUBLIC_SUPABASE_URL: '',
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: '',
  SUPABASE_SERVICE_ROLE_KEY: '',
  NEXT_PUBLIC_SITE_URL: '',
};

const checks = [
  ['TypeScript', ['node_modules/typescript/bin/tsc', '--noEmit']],
  ['Regression tests', ['--experimental-vm-modules', '--test', 'tests/*.test.mjs']],
  ['Credential-free production build', ['node_modules/next/dist/bin/next', 'build']],
];

for (const [label, args] of checks) {
  console.log('\n' + label);
  const result = spawnSync(process.execPath, args, { cwd, env, stdio: 'inherit' });
  if (result.error || result.status !== 0) {
    console.error(label + ' failed.');
    process.exit(result.status || 1);
  }
}
console.log('\nOffline checks passed. Hosted workflow and deployment acceptance are separate.');
