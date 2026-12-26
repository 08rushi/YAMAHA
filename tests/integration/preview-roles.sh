#!/usr/bin/env bash
# A temporary Next preview and real Auth/PostgREST stack on a disposable hosted runner.
set -euo pipefail
[[ "${RUNNER_ENVIRONMENT:-}" == github-hosted ]]
cd "$(dirname "$0")/../.."
work=$(mktemp -d)
cleanup() {
  if [[ -n "${pid:-}" ]]; then kill "$pid" || true; fi
  (cd "$work" && supabase stop --no-backup >/dev/null) || true
}
trap cleanup EXIT
unset DATABASE_URL SUPABASE_ACCESS_TOKEN SUPABASE_DB_PASSWORD
(
  cd "$work"
  supabase init
  supabase start -x studio,storage-api,imgproxy,edge-runtime,realtime,logflare,vector,supavisor,mailpit,postgres-meta > /dev/null
  supabase status -o json > local.json
)
export NEXT_PUBLIC_APP_ENV=local
export NEXT_PUBLIC_SITE_URL=http://127.0.0.1:3017
export NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
[[ "$(jq -r .API_URL "$work/local.json")" == "$NEXT_PUBLIC_SUPABASE_URL" ]]
export NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="$(jq -er .ANON_KEY "$work/local.json")"
export SUPABASE_SERVICE_ROLE_KEY="$(jq -er .SERVICE_ROLE_KEY "$work/local.json")"
echo "::add-mask::$SUPABASE_SERVICE_ROLE_KEY"
test -n "$SUPABASE_SERVICE_ROLE_KEY" && test -n "$NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"
export PGPASSWORD=postgres
db=(psql -X -h 127.0.0.1 -p 54322 -U postgres -d postgres -v ON_ERROR_STOP=1)
for file in supabase/migrations/*.sql; do "${db[@]}" -q -f "$file"; done
"${db[@]}" -c "notify pgrst, 'reload schema'"
npm run build
node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3017 &
pid=$!
curl --retry 20 --retry-connrefused --retry-delay 1 -fsS "$NEXT_PUBLIC_SITE_URL/login" -o /dev/null
node tests/integration/public-accessibility.mjs
YAMAHA_DISPOSABLE_PREVIEW=1 node tests/integration/preview-roles.mjs
