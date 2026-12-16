import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import {
  PRODUCTION_PROJECT_REF,
  STAGING_PROJECT_REF,
  assessDeploymentSupabaseConfig,
  assessDevelopmentSupabaseUrl,
  classifySupabaseUrl,
  enforceSupabaseEnvironment,
} from '../lib/config/supabase-environment.mjs';
import nextConfig from '../next.config.mjs';

const prodUrl = `https://${PRODUCTION_PROJECT_REF}.supabase.co`;
const stagingUrl = `https://${STAGING_PROJECT_REF}.supabase.co`;
const otherUrl = 'https://abcdefghijklmnopqrst.supabase.co';
const DEV = 'phase-development-server';
const BUILD = 'phase-production-build';
const SERVER = 'phase-production-server';

describe('development guard: production is explicitly approved', () => {
  it('allows the yamaha-dealership production project reference', () => {
    assert.deepEqual(assessDevelopmentSupabaseUrl(prodUrl), { ok: true });
  });

  it('allows production URL variants with case, trailing slash, default port or whitespace', () => {
    for (const url of [prodUrl.toUpperCase(), `${prodUrl}/`, `  ${prodUrl}  `, `${prodUrl}:443`]) {
      assert.deepEqual(assessDevelopmentSupabaseUrl(url), { ok: true }, url);
    }
  });

  it('does not echo an unapproved URL, project reference or any key in its message', () => {
    const verdict = assessDevelopmentSupabaseUrl(otherUrl);
    assert.ok(!verdict.message.includes(otherUrl));
    assert.ok(!verdict.message.includes('abcdefghijklmnopqrst'));
    assert.ok(!verdict.message.includes('supabase.co'));
    assert.ok(!verdict.message.includes('https://'));
  });
});

describe('development guard: only production and local Supabase are allowed', () => {
  it('rejects the paused staging project and any other hosted project', () => {
    const verdict = assessDevelopmentSupabaseUrl(stagingUrl);
    assert.equal(verdict.ok, false);
    assert.equal(verdict.code, 'unapproved');
  });

  it('allows a local Supabase stack', () => {
    for (const url of ['http://127.0.0.1:54321', 'http://localhost:54321', 'http://[::1]:54321']) {
      assert.deepEqual(assessDevelopmentSupabaseUrl(url), { ok: true }, url);
    }
  });

  it('refuses any other hosted project (fail closed)', () => {
    const verdict = assessDevelopmentSupabaseUrl(otherUrl);
    assert.equal(verdict.ok, false);
    assert.equal(verdict.code, 'unapproved');
  });
});

describe('development guard: missing and malformed configuration', () => {
  it('fails when the URL is missing or blank', () => {
    for (const value of [undefined, null, '', '   ']) {
      const verdict = assessDevelopmentSupabaseUrl(value);
      assert.equal(verdict.ok, false);
      assert.equal(verdict.code, 'missing');
    }
  });

  it('fails when the URL is malformed or unsupported', () => {
    for (const value of [
      'not a url',
      'supabase.co',
      'https://',
      'ftp://yfojteobttzdctkcetow.supabase.co',
      'https://example.com',
      'http://yfojteobttzdctkcetow.supabase.co', // hosted projects must use https
      `https://user:pass@${STAGING_PROJECT_REF}.supabase.co`,
      `https://${PRODUCTION_PROJECT_REF}@${STAGING_PROJECT_REF}.supabase.co`,
      42,
      {},
    ]) {
      const verdict = assessDevelopmentSupabaseUrl(value);
      assert.equal(verdict.ok, false, String(value));
      assert.equal(verdict.code, 'invalid', String(value));
    }
  });

  it('refuses a URL that carries a path, query or fragment (the dashboard REST address breaks every request)', () => {
    for (const base of [stagingUrl, prodUrl]) {
      for (const suffix of ['/rest/v1/', '/rest/v1', '/auth/v1', '/anything', '?x=1', '#frag']) {
        const dev = assessDevelopmentSupabaseUrl(base + suffix);
        assert.equal(dev.ok, false, base + suffix);
        assert.equal(dev.code, 'invalid', base + suffix);
        for (const marker of ['staging', 'production', 'local']) {
          assert.equal(assessDeploymentSupabaseConfig(marker, base + suffix).ok, false, `${marker} ${base}${suffix}`);
        }
      }
    }
    // The bare origin, with or without one trailing slash, is still fine.
    assert.deepEqual(assessDevelopmentSupabaseUrl(prodUrl), { ok: true });
    assert.deepEqual(assessDevelopmentSupabaseUrl(`${prodUrl}/`), { ok: true });
    assert.deepEqual(assessDeploymentSupabaseConfig('production', `${prodUrl}/`), { ok: true });
  });

  it('is not fooled by look-alike hosts', () => {
    for (const host of [
      `${STAGING_PROJECT_REF}.supabase.co.evil.example`,
      `evil-${STAGING_PROJECT_REF}.supabase.co`,
      `${STAGING_PROJECT_REF}.supabase.com`,
      `${PRODUCTION_PROJECT_REF}.supabase.co.evil.example`,
    ]) {
      assert.equal(classifySupabaseUrl(`https://${host}`).kind, 'invalid', host);
      assert.equal(assessDevelopmentSupabaseUrl(`https://${host}`).ok, false, host);
    }
  });
});

describe('deployment guard: marker must match the Supabase project', () => {
  it('allows staging marker with the staging project and production marker with the production project', () => {
    assert.deepEqual(assessDeploymentSupabaseConfig('staging', stagingUrl), { ok: true });
    assert.deepEqual(assessDeploymentSupabaseConfig('production', prodUrl), { ok: true });
  });

  it('accepts the marker case-insensitively and with whitespace', () => {
    assert.deepEqual(assessDeploymentSupabaseConfig('  Production ', prodUrl), { ok: true });
    assert.deepEqual(assessDeploymentSupabaseConfig('STAGING', `${stagingUrl}/`), { ok: true });
  });

  it('refuses a staging deployment that points at production, and the reverse', () => {
    const a = assessDeploymentSupabaseConfig('staging', prodUrl);
    const b = assessDeploymentSupabaseConfig('production', stagingUrl);
    assert.equal(a.ok, false);
    assert.equal(a.code, 'mismatch');
    assert.equal(b.ok, false);
    assert.equal(b.code, 'mismatch');
  });

  it('refuses another hosted project or a local Supabase stack in a deployed environment', () => {
    for (const marker of ['staging', 'production']) {
      for (const url of [otherUrl, 'http://127.0.0.1:54321', 'http://localhost:54321']) {
        const verdict = assessDeploymentSupabaseConfig(marker, url);
        assert.equal(verdict.ok, false, `${marker} ${url}`);
        assert.equal(verdict.code, 'mismatch', `${marker} ${url}`);
      }
    }
  });

  it('refuses a deployed marker when the URL is missing or malformed', () => {
    for (const marker of ['staging', 'production']) {
      for (const url of [undefined, '', '   ']) {
        assert.equal(assessDeploymentSupabaseConfig(marker, url).code, 'missing');
      }
      for (const url of ['not a url', 'http://yfojteobttzdctkcetow.supabase.co', `https://x@${STAGING_PROJECT_REF}.supabase.co`]) {
        assert.equal(assessDeploymentSupabaseConfig(marker, url).code, 'invalid', url);
      }
    }
  });

  it('refuses an unknown or non-string marker', () => {
    for (const marker of ['prod', 'preview', 'development', 'true', 7, {}]) {
      const verdict = assessDeploymentSupabaseConfig(marker, stagingUrl);
      assert.equal(verdict.ok, false, String(marker));
      assert.equal(verdict.code, 'invalid_marker', String(marker));
    }
  });

  it('refuses a configured URL with no marker, but allows a fully unconfigured build', () => {
    for (const url of [prodUrl, stagingUrl, otherUrl, 'not a url']) {
      for (const marker of [undefined, null, '', '  ']) {
        const verdict = assessDeploymentSupabaseConfig(marker, url);
        assert.equal(verdict.ok, false, `${marker} ${url}`);
        assert.equal(verdict.code, 'marker_missing', `${marker} ${url}`);
      }
    }
    for (const marker of [undefined, null, '']) {
      for (const url of [undefined, null, '', '  ']) {
        assert.deepEqual(assessDeploymentSupabaseConfig(marker, url), { ok: true });
      }
    }
  });

  it('applies the development rule to the "local" marker, including the explicitly approved production project', () => {
    assert.equal(assessDeploymentSupabaseConfig('local', stagingUrl).code, 'unapproved');
    assert.deepEqual(assessDeploymentSupabaseConfig('local', 'http://127.0.0.1:54321'), { ok: true });
    assert.deepEqual(assessDeploymentSupabaseConfig('local', prodUrl), { ok: true });
    assert.equal(assessDeploymentSupabaseConfig('local', undefined).code, 'missing');
    assert.equal(assessDeploymentSupabaseConfig('local', otherUrl).code, 'unapproved');
  });

  it('never echoes a URL, project reference or the supplied marker value in any message', () => {
    const verdicts = [
      assessDeploymentSupabaseConfig('staging', prodUrl),
      assessDeploymentSupabaseConfig('production', stagingUrl),
      assessDeploymentSupabaseConfig(undefined, prodUrl),
      assessDeploymentSupabaseConfig('secret-looking-value', stagingUrl),
      assessDeploymentSupabaseConfig('production', 'https://x:pw@example.com'),
      assessDeploymentSupabaseConfig('production', undefined),
    ];
    for (const verdict of verdicts) {
      assert.equal(verdict.ok, false);
      // Values that must never appear. The generic format hint "https://<project-ref>.supabase.co"
      // used by the 'invalid' message is documentation, not a configured value, so it is not forbidden there.
      const forbidden = [PRODUCTION_PROJECT_REF, STAGING_PROJECT_REF, 'secret-looking-value', 'example.com', ':pw'];
      if (verdict.code !== 'invalid') forbidden.push('supabase.co', 'https://');
      for (const value of forbidden) {
        assert.ok(!verdict.message.includes(value), `${verdict.code} leaked "${value}"`);
      }
    }
  });
});

describe('enforceSupabaseEnvironment selects the rule by Next.js phase', () => {
  it('development: allows the explicitly approved production project; still rejects missing and malformed values', () => {
    assert.doesNotThrow(() => enforceSupabaseEnvironment(DEV, { NEXT_PUBLIC_SUPABASE_URL: prodUrl }));
    assert.throws(() => enforceSupabaseEnvironment(DEV, {}), /not set/);
    assert.throws(() => enforceSupabaseEnvironment(DEV, { NEXT_PUBLIC_SUPABASE_URL: 'nope' }), /not a valid/);
    assert.throws(() => enforceSupabaseEnvironment(DEV, { NEXT_PUBLIC_SUPABASE_URL: stagingUrl }), /not approved/);
  });

  it('development allows production when the marker is production', () => {
    assert.doesNotThrow(
      () => enforceSupabaseEnvironment(DEV, { NEXT_PUBLIC_APP_ENV: 'production', NEXT_PUBLIC_SUPABASE_URL: prodUrl }),
    );
  });

  it('production build and production server apply the deployment rule', () => {
    for (const phase of [BUILD, SERVER]) {
      assert.doesNotThrow(() => enforceSupabaseEnvironment(phase, { NEXT_PUBLIC_APP_ENV: 'production', NEXT_PUBLIC_SUPABASE_URL: prodUrl, NEXT_PUBLIC_SITE_URL: 'https://showroom.example' }), phase);
      assert.doesNotThrow(() => enforceSupabaseEnvironment(phase, { NEXT_PUBLIC_APP_ENV: 'staging', NEXT_PUBLIC_SUPABASE_URL: stagingUrl }), phase);
      assert.doesNotThrow(() => enforceSupabaseEnvironment(phase, {}), `${phase} unconfigured`);
      assert.throws(() => enforceSupabaseEnvironment(phase, { NEXT_PUBLIC_APP_ENV: 'staging', NEXT_PUBLIC_SUPABASE_URL: prodUrl }), /does not point at the staging/, phase);
      assert.throws(() => enforceSupabaseEnvironment(phase, { NEXT_PUBLIC_APP_ENV: 'production', NEXT_PUBLIC_SUPABASE_URL: stagingUrl }), /does not point at the production/, phase);
      assert.throws(() => enforceSupabaseEnvironment(phase, { NEXT_PUBLIC_SUPABASE_URL: prodUrl }), /NEXT_PUBLIC_APP_ENV is not/, phase);
    }
  });

  it('requires a non-local HTTPS site origin for a production build and server', () => {
    const env = { NEXT_PUBLIC_APP_ENV: ' Production ', NEXT_PUBLIC_SUPABASE_URL: prodUrl };
    for (const phase of [BUILD, SERVER]) {
      for (const url of [undefined, 'http://showroom.example', 'https://localhost', 'https://127.0.0.2',
        'https://[::1]', 'https://showroom.example/auth/callback', 'https://showroom.example/?',
        'https://showroom.example/#', 'https://private@showroom.example', 'https://showroom.example\\path']) {
        assert.throws(() => enforceSupabaseEnvironment(phase, { ...env, NEXT_PUBLIC_SITE_URL: url }),
          { message: 'NEXT_PUBLIC_SITE_URL must be a non-local HTTPS origin for production authentication redirects.' });
      }
      assert.doesNotThrow(() => enforceSupabaseEnvironment(phase, { ...env, NEXT_PUBLIC_SITE_URL: 'https://showroom.example/' }));
    }
  });

  it('other phases are a no-op', () => {
    for (const phase of ['phase-export', 'phase-analyze', 'phase-test']) {
      assert.doesNotThrow(() => enforceSupabaseEnvironment(phase, { NEXT_PUBLIC_SUPABASE_URL: prodUrl }), phase);
      assert.doesNotThrow(() => enforceSupabaseEnvironment(phase, {}), phase);
    }
  });
});

describe('next.config.mjs wiring', () => {
  const saved = {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    env: process.env.NEXT_PUBLIC_APP_ENV,
    site: process.env.NEXT_PUBLIC_SITE_URL,
  };
  afterEach(() => {
    for (const [key, value] of [['NEXT_PUBLIC_SUPABASE_URL', saved.url], ['NEXT_PUBLIC_APP_ENV', saved.env], ['NEXT_PUBLIC_SITE_URL', saved.site]]) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  it('starts the dev server against the explicitly approved production project', () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = prodUrl;
    assert.equal(nextConfig(DEV).reactStrictMode, true);
  });

  it('rejects the paused staging project in local development', () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = stagingUrl;
    assert.throws(() => nextConfig(DEV), /not approved/);
  });

  it('preserves the existing Next.js config while targeting production', () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = prodUrl;
    const config = nextConfig(DEV);
    assert.equal(config.reactStrictMode, true);
    assert.equal(config.images.unoptimized, true);
    assert.deepEqual(
      config.images.remotePatterns.map((pattern) => pattern.hostname),
      ['images.unsplash.com', 'www.yamaha-motor-india.com', 'ev.yamaha-motor-india.com'],
    );
    assert.deepEqual(config.experimental, { agentUpgrade: 'security' });
  });

  it('allows a correctly configured production build and server', () => {
    process.env.NEXT_PUBLIC_APP_ENV = 'production';
    process.env.NEXT_PUBLIC_SUPABASE_URL = prodUrl;
    process.env.NEXT_PUBLIC_SITE_URL = 'https://showroom.example';
    assert.equal(nextConfig(BUILD).reactStrictMode, true);
    assert.equal(nextConfig(SERVER).reactStrictMode, true);
  });

  it('fails a production build whose marker does not match the project, or has no marker', () => {
    process.env.NEXT_PUBLIC_APP_ENV = 'staging';
    process.env.NEXT_PUBLIC_SUPABASE_URL = prodUrl;
    assert.throws(() => nextConfig(BUILD), /does not point at the staging/);
    delete process.env.NEXT_PUBLIC_APP_ENV;
    assert.throws(() => nextConfig(BUILD), /NEXT_PUBLIC_APP_ENV is not/);
  });

  it('allows an unconfigured build (no marker, no Supabase URL)', () => {
    delete process.env.NEXT_PUBLIC_APP_ENV;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    assert.equal(nextConfig(BUILD).reactStrictMode, true);
  });
});
