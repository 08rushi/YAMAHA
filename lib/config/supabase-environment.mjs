/**
 * Single source of truth for which Supabase project a given environment may talk to.
 *
 * Used by next.config.mjs to verify the configured Supabase project. Local development
 * is intentionally permitted against yamaha-dealership production for all Yamaha workspaces.
 * It is deliberately a pure function with no logging, so it can be unit tested and can never
 * print credentials or environment values.
 *
 * Project references are public identifiers (they appear in every project URL), not secrets.
 */

export const PRODUCTION_PROJECT_REF = 'ckbqnhgvdbakwdpveepe';
export const STAGING_PROJECT_REF = 'yfojteobttzdctkcetow';

/**
 * Hosted projects a local development server is allowed to use.
 * Explicit project policy: every Yamaha workspace connects to the live yamaha-dealership
 * database; local development therefore targets production. Treat all writes as live operations.
 */
export const DEVELOPMENT_ALLOWED_PROJECT_REFS = Object.freeze([PRODUCTION_PROJECT_REF]);

const HOSTED_HOST = /^([a-z0-9]{20})\.supabase\.co$/;
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

/**
 * Describe where a Supabase URL points, without echoing it back.
 * @param {string | undefined | null} rawUrl
 * @returns {{ kind: 'missing' | 'invalid' | 'local' | 'hosted', projectRef?: string }}
 */
export function classifySupabaseUrl(rawUrl) {
  if (rawUrl === undefined || rawUrl === null) return { kind: 'missing' };
  if (typeof rawUrl !== 'string') return { kind: 'invalid' };
  if (rawUrl.trim() === '') return { kind: 'missing' };

  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { kind: 'invalid' };
  }

  // Reject credentials in the URL (https://user@host) and non-http(s) schemes.
  if (parsed.username || parsed.password) return { kind: 'invalid' };
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return { kind: 'invalid' };
  // The client appends /auth/v1, /rest/v1 and so on itself. A URL that already carries a path (for example the
  // dashboard's "…/rest/v1/" address) breaks every request with a 404, so it is refused up front.
  if ((parsed.pathname !== '/' && parsed.pathname !== '') || parsed.search || parsed.hash) return { kind: 'invalid' };

  const host = parsed.hostname.toLowerCase();
  if (LOCAL_HOSTS.has(host)) return { kind: 'local' };

  // Anchored match: look-alike hosts such as "<ref>.supabase.co.evil.example" do not match.
  const match = HOSTED_HOST.exec(host);
  if (!match || parsed.protocol !== 'https:') return { kind: 'invalid' };
  return { kind: 'hosted', projectRef: match[1] };
}

/**
 * Decide whether a local development server may start with this Supabase URL.
 * Fails closed unless the URL targets the approved production project or a local Supabase stack.
 *
 * @param {string | undefined | null} rawUrl value of NEXT_PUBLIC_SUPABASE_URL
 * @returns {{ ok: true } | { ok: false, code: 'missing' | 'invalid' | 'production' | 'unapproved', message: string }}
 */
export function assessDevelopmentSupabaseUrl(rawUrl) {
  const target = classifySupabaseUrl(rawUrl);

  if (target.kind === 'missing') {
    return {
      ok: false,
      code: 'missing',
      message:
        'NEXT_PUBLIC_SUPABASE_URL is not set. Configure the approved production Supabase project or a local stack (see docs/ENVIRONMENT_CONFIGURATION.md).',
    };
  }
  if (target.kind === 'invalid') {
    return {
      ok: false,
      code: 'invalid',
      message:
        'NEXT_PUBLIC_SUPABASE_URL is not a valid Supabase project URL (expected https://<project-ref>.supabase.co with no path, for example without /rest/v1).',
    };
  }
  if (target.kind === 'local') return { ok: true };

  if (!DEVELOPMENT_ALLOWED_PROJECT_REFS.includes(target.projectRef)) {
    return {
      ok: false,
      code: 'unapproved',
      message:
        'Refusing to start the development server: NEXT_PUBLIC_SUPABASE_URL points at a Supabase project that is not approved for local development.',
    };
  }
  return { ok: true };
}

/** Values accepted for the NEXT_PUBLIC_APP_ENV marker. */
export const APP_ENVIRONMENTS = Object.freeze(['local', 'staging', 'production']);

/** The only Supabase project each deployed environment may use. */
export const DEPLOYMENT_PROJECT_REFS = Object.freeze({
  staging: STAGING_PROJECT_REF,
  production: PRODUCTION_PROJECT_REF,
});

/**
 * Validate a built or started application (`next build` / `next start`) against its declared environment.
 *
 * Rules (fail closed, messages never include the URL, project reference or any key):
 *  - marker "staging"    -> URL must be the staging project
 *  - marker "production" -> URL must be the production project
 *  - marker "local"      -> same rule as `next dev` (production project or a local Supabase stack)
 *  - marker present but URL missing, malformed, local or for another project -> refused
 *  - URL present but no marker -> refused (the project cannot be verified)
 *  - marker AND URL both absent -> allowed (unconfigured build: public pages only, no Supabase)
 *
 * @param {string | undefined | null} rawAppEnv value of NEXT_PUBLIC_APP_ENV
 * @param {string | undefined | null} rawUrl value of NEXT_PUBLIC_SUPABASE_URL
 * @returns {{ ok: true } | { ok: false, code: string, message: string }}
 */
export function assessDeploymentSupabaseConfig(rawAppEnv, rawUrl) {
  const hasMarker = typeof rawAppEnv === 'string' && rawAppEnv.trim() !== '';
  const target = classifySupabaseUrl(rawUrl);

  if (!hasMarker) {
    if (rawAppEnv !== undefined && rawAppEnv !== null && typeof rawAppEnv !== 'string') {
      return fail('invalid_marker', 'NEXT_PUBLIC_APP_ENV must be one of: local, staging, production.');
    }
    if (target.kind === 'missing') return { ok: true };
    return fail(
      'marker_missing',
      'NEXT_PUBLIC_SUPABASE_URL is set but NEXT_PUBLIC_APP_ENV is not. Set NEXT_PUBLIC_APP_ENV to local, staging or production so the Supabase project can be verified (see docs/ENVIRONMENT_CONFIGURATION.md).',
    );
  }

  const appEnv = rawAppEnv.trim().toLowerCase();
  if (!APP_ENVIRONMENTS.includes(appEnv)) {
    return fail('invalid_marker', 'NEXT_PUBLIC_APP_ENV must be one of: local, staging, production.');
  }

  if (appEnv === 'local') return assessDevelopmentSupabaseUrl(rawUrl);

  if (target.kind === 'missing') {
    return fail('missing', `NEXT_PUBLIC_APP_ENV is "${appEnv}" but NEXT_PUBLIC_SUPABASE_URL is not set.`);
  }
  if (target.kind === 'invalid') {
    return fail('invalid', 'NEXT_PUBLIC_SUPABASE_URL is not a valid Supabase project URL (expected https://<project-ref>.supabase.co with no path, for example without /rest/v1).');
  }
  if (target.kind === 'local' || target.projectRef !== DEPLOYMENT_PROJECT_REFS[appEnv]) {
    return fail(
      'mismatch',
      `NEXT_PUBLIC_APP_ENV is "${appEnv}" but NEXT_PUBLIC_SUPABASE_URL does not point at the ${appEnv} Supabase project. Refusing to continue.`,
    );
  }
  return { ok: true };
}

function fail(code, message) {
  return { ok: false, code, message };
}

function isProductionSiteOrigin(value) {
  if (typeof value !== 'string' || value !== value.trim() || !/^https:\/\/[^\s/?#\\]+\/?$/i.test(value) || !URL.canParse(value)) return false;
  const url = new URL(value);
  const hostname = url.hostname.replace(/\.$/, '');
  return !url.username && !url.password && !value.includes('@') &&
    !LOCAL_HOSTS.has(hostname) && !hostname.endsWith('.localhost') && !hostname.startsWith('127.');
}

/**
 * Throw if the environment is not allowed for the given Next.js phase.
 *  - phase-development-server           -> approved production or local Supabase
 *  - phase-production-build / -server   -> deployed project pairing and production site origin
 *  - every other phase (export, analyze, test) -> no-op
 *
 * @param {string} phase Next.js phase constant
 * @param {NodeJS.ProcessEnv} env
 */
export function enforceSupabaseEnvironment(phase, env) {
  let verdict;
  if (phase === 'phase-development-server') {
    verdict = assessDevelopmentSupabaseUrl(env.NEXT_PUBLIC_SUPABASE_URL);
  } else if (phase === 'phase-production-build' || phase === 'phase-production-server') {
    verdict = assessDeploymentSupabaseConfig(env.NEXT_PUBLIC_APP_ENV, env.NEXT_PUBLIC_SUPABASE_URL);
  } else {
    return;
  }
  if (!verdict.ok) throw new Error(verdict.message);
  if ((phase === 'phase-production-build' || phase === 'phase-production-server') &&
    env.NEXT_PUBLIC_APP_ENV?.trim().toLowerCase() === 'production' && !isProductionSiteOrigin(env.NEXT_PUBLIC_SITE_URL)) {
    throw new Error('NEXT_PUBLIC_SITE_URL must be a non-local HTTPS origin for production authentication redirects.');
  }
}
