#!/usr/bin/env bash
# Start an empty cluster. Never use an existing PG connection or Supabase project.
set -euo pipefail
cd "$(dirname "$0")/../.."
export PATH="$(pg_config --bindir):$PATH"
work=$(mktemp -d)
cleanup() {
  if [[ -f "$work/db/postmaster.pid" ]]; then
    pg_ctl -D "$work/db" -m fast -w stop || return
  fi
  rm -rf -- "$work"
}
trap cleanup EXIT
unset PGHOSTADDR PGSERVICE PGSERVICEFILE PGOPTIONS PGSSLMODE DATABASE_URL
export PGHOST=127.0.0.1 PGPORT=55439 PGUSER=postgres PGDATABASE=postgres
PGPASSWORD=$(openssl rand -hex 24)
export PGPASSWORD
initdb -D "$work/db" -U postgres --auth=scram-sha-256 --pwfile=<(echo "$PGPASSWORD") --encoding=UTF8 --locale=C
pg_ctl -D "$work/db" -o "-h 127.0.0.1 -p 55439 -k $work" -w start
run_sql() { psql -X --set=ON_ERROR_STOP=1 "$@"; }
run_sql <<'SQL'
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create table auth.users(id uuid primary key, email text, email_confirmed_at timestamptz, raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
$$;
grant usage on schema auth, public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
SQL
for file in supabase/migrations/*.sql; do
  echo "Applying $file"
  run_sql -q -f "$file"
done
for name in payment-request-idempotency customer-invoices owner-analytics customer-service-notices notifications; do
  run_sql -f "tests/integration/$name.sql"
  echo "Passed $name"
done

# The journey requires empty Auth data. Each suite commits fixtures in its own database.
for db in billing journey booking appointments materials; do
  createdb --maintenance-db=template1 --template=postgres "$db"
done
run_sql -d booking -f tests/integration/customer-booking-checks.sql

node --experimental-vm-modules --input-type=module <<'JS'
import { createRequire } from 'node:module';
import { verifyAccountingConcurrency } from './tests/integration/accounting-concurrency.mjs';
import { verifyAppointmentConcurrency } from "./tests/integration/appointment-concurrency.mjs";
import { verifyCustomerJourney } from './tests/integration/customer-journey.mjs';
import { verifyMaterials } from './tests/integration/job-materials.mjs';
const postgres = createRequire(process.env.RUNNER_TEMP + "/guest-tools/package.json")("postgres");
for (const [database, verify] of [['billing', verifyAccountingConcurrency], ['journey', verifyCustomerJourney], ['appointments', verifyAppointmentConcurrency], ['materials', verifyMaterials]]) {
  const sql = postgres({
    host: '127.0.0.1', port: 55439, database, username: 'postgres',
    password: process.env.PGPASSWORD, max: 5, connect_timeout: 5,
  });
  try {
    await verify(sql);
    console.log('Passed', verify.name);
  } finally {
    await sql.end({ timeout: 5 });
  }
}
JS
