import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

// Run after verify-offline.mjs. This checks HTTP behavior, not signed-in workflows.
const origin = 'http://127.0.0.1:3029';
const child = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '3029'], {
  cwd: fileURLToPath(new URL('../../', import.meta.url)),
  env: { ...process.env, NEXT_PUBLIC_APP_ENV: '', NEXT_PUBLIC_SUPABASE_URL: '',
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: '', SUPABASE_SERVICE_ROLE_KEY: '', NEXT_PUBLIC_SITE_URL: '' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let output = '';
child.stdout.on('data', chunk => { output += chunk; });
child.stderr.on('data', chunk => { output += chunk; });
const exited = once(child, 'exit');
try {
  for (let attempt = 0; !output.includes('Ready in'); attempt++) {
    assert.ok(child.exitCode === null && attempt < 100, 'Preview did not become ready');
    await delay(100);
  }
  for (const path of ['/', '/about', '/motorcycles', '/scooters', '/electric', '/accessories', '/services', '/compare', '/blogs', '/request', '/login']) {
    const response = await fetch(origin + path, { redirect: 'manual', signal: AbortSignal.timeout(15000) });
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get('content-type'), /text\/html/, path);
    assert.match(await response.text(), /<html/, path);
    console.log('PASS ' + path);
  }
  for (const path of ['/dashboard/user', '/dashboard/staff', '/dashboard/owner', '/dashboard/owner/analytics']) {
    const response = await fetch(origin + path, { redirect: 'manual', signal: AbortSignal.timeout(15000) });
    assert.ok([307, 308].includes(response.status), path + ' must redirect');
    assert.equal(new URL(response.headers.get('location'), origin).pathname, '/login', path);
    console.log('PASS signed-out redirect ' + path);
  }
  const missing = await fetch(origin + '/this-route-does-not-exist', { signal: AbortSignal.timeout(15000) });
  assert.equal(missing.status, 404);
  console.log('PASS missing route returns 404');
  if (process.argv.includes('--timings')) {
    const measurements = [];
    for (const path of ['/', '/motorcycles', '/services', '/login']) {
      // Warm the route before sampling. Consume each body so transfer time is included.
      await (await fetch(origin + path)).arrayBuffer();
      const samples = [];
      for (let index = 0; index < 20; index++) {
        const start = performance.now();
        const response = await fetch(origin + path, { signal: AbortSignal.timeout(15000) });
        assert.equal(response.status, 200, path);
        await response.arrayBuffer();
        samples.push(performance.now() - start);
      }
      samples.sort((a, b) => a - b);
      measurements.push({ path, samples: samples.length,
        p50Ms: Number(samples[9].toFixed(2)), p95Ms: Number(samples[18].toFixed(2)) });
    }
    console.log(JSON.stringify({ scope: 'Warm sequential loopback HTTP including body; no browser, database or load simulation', measurements }, null, 2));
  }
} finally {
  child.kill();
  await exited;
}
