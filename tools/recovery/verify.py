"""Verify an encrypted Yamaha snapshot in a disposable, single-user PostgreSQL cluster."""
import argparse
import base64
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import time

from export import KEY, PROJECT, TABLES

VAULT = Path.home() / "YamahaBackups"
BIN = Path(os.environ["LOCALAPPDATA"]) / "YamahaDR/pgsql/bin"
MIGRATIONS = Path(__file__).resolve().parents[2] / "supabase/migrations"
GPG = Path("C:/Program Files/Git/usr/bin/gpg.exe")


def msys(path):
    return "/" + path.drive[0].lower() + path.as_posix()[2:]


def decrypt(path, digest):
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest.lower():
        raise SystemExit("Ciphertext digest mismatch")
    command = r"""
    $ErrorActionPreference='Stop'
    $p=Join-Path $env:APPDATA 'YamahaRecovery\key.dpapi'
    $s=[Security.Cryptography.ProtectedData]::Unprotect(
      [IO.File]::ReadAllBytes($p), $null, [Security.Cryptography.DataProtectionScope]::CurrentUser)
    [Console]::OpenStandardOutput().Write($s,0,$s.Length)
    """
    secret = subprocess.run(["pwsh", "-NoProfile", "-NonInteractive", "-Command", command],
                            capture_output=True, check=True).stdout
    # Match the CRLF used by PowerShell during key provisioning.
    proc = subprocess.run([GPG, "--no-options", "--homedir", msys(KEY.parent), "--batch",
                           "--pinentry-mode", "loopback", "--passphrase-fd", "0",
                           "--status-fd", "2", "--decrypt", msys(path)],
                          input=secret + b"\r\n", capture_output=True, timeout=60)
    if proc.returncode or b"[GNUPG:] GOODMDC" not in proc.stderr:
        raise SystemExit("OpenPGP decryption or integrity check failed")
    return proc.stdout


def execute(cluster, sql, stage):
    # No libpq target or PostgreSQL service. The backend exits at EOF.
    proc = subprocess.run([BIN / "postgres.exe", "--single", "-D", cluster, "-j",
                           "-c", "timezone=UTC", "-c", "log_min_error_statement=panic",
                           "-c", "log_error_verbosity=terse", "postgres"],
                          input=(sql.strip() + "\n\n").encode(), capture_output=True, timeout=100)
    error = re.search(rb"(?:ERROR|FATAL|PANIC):\s*([^\r\n]+)", proc.stderr)
    if error or proc.returncode:
        # Never print server output containing values or statements.
        reason = "backend error"
        if error:
            reason = re.split(r"""["'(:]""", error[1].decode(errors="replace"))[0][:55]
        raise SystemExit(f"{stage} failed ({proc.returncode}) {reason}")
    return proc.stdout


def restore(cluster, raw):
    subprocess.run([BIN / "initdb.exe", "-D", cluster, "-U", "postgres", "--locale=C",
                    "-E", "UTF8", "--no-sync", "--auth=reject"], check=True,
                   capture_output=True, timeout=120)
    execute(cluster, """
        create role anon;
        create role authenticated;
        create role service_role bypassrls;
        create schema auth;
        create function auth.uid() returns uuid language sql stable as $$select null::uuid$$;
        create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb, original jsonb);
        create table auth.identities(user_id uuid references auth.users, original jsonb);
        create schema supabase_migrations;
        create table supabase_migrations.schema_migrations(version text primary key, original jsonb);
    """, "bootstrap")
    scripts = sorted(MIGRATIONS.glob("*.sql"))
    if len(scripts) != 16:
        raise SystemExit("Review the migration set for this snapshot first")
    for file in scripts:
        sql = file.read_text(encoding="utf-8-sig")
        execute(cluster, "begin;\n" + "\n".join(l for l in sql.splitlines() if l.strip())
                + "\ncommit;", file.stem)
    # This legacy table has no local migration. Never execute SQL from the payload.
    execute(cluster, """
        create table public.public_request_rate_limits(
          identifier_hash text primary key check(identifier_hash ~ '^[0-9a-f]{64}$'),
          request_timestamps timestamptz[] not null check(cardinality(request_timestamps)>0),
          updated_at timestamptz not null default now());
        create index public_request_rate_limits_updated_idx on public.public_request_rate_limits(updated_at);
        alter table public.public_request_rate_limits enable row level security;
        grant all on public.public_request_rate_limits to service_role;
        create table recovery_source (doc jsonb);
        insert into recovery_source values(convert_from(decode('""" +
        base64.b64encode(raw).decode("ascii") + """','base64'),'UTF8')::jsonb);
    """, "snapshot import")
    # Suppress only side-effect triggers. Foreign keys and checks remain enforced.
    execute(cluster, """
        truncate public.app_roles, public.showroom_settings cascade;
        alter table auth.users disable trigger user;
        alter table public.service_appointments disable trigger user;
        insert into auth.users select (v->>'id')::uuid,v->>'email',v->'raw_user_meta_data',v
          from recovery_source, jsonb_array_elements(doc->'rows'->'auth.users') v;
        insert into auth.identities select (v->>'user_id')::uuid,v
          from recovery_source, jsonb_array_elements(doc->'rows'->'auth.identities') v;
        insert into supabase_migrations.schema_migrations select v->>'version',v
          from recovery_source, jsonb_array_elements(doc->'rows'->'supabase_migrations.schema_migrations') v;
    """, "identity and ledger restore")
    for table in TABLES:
        execute(cluster, f"""insert into public.{table} overriding system value
          select t.* from recovery_source, jsonb_populate_recordset(null::public.{table},
          doc->'rows'->'public.{table}') t;""", table)
    execute(cluster, """
        alter table auth.users enable trigger user;
        alter table public.service_appointments enable trigger user;
        select setval('public.service_notice_events_id_seq',
          (doc->'sequence'->>'last_value')::bigint,(doc->'sequence'->>'is_called')::boolean)
          from recovery_source;
    """, "sequence restore")
    for table in [*("public." + t for t in TABLES), "auth.users", "auth.identities",
                  "supabase_migrations.schema_migrations"]:
        value = "to_jsonb(t)" if table.startswith("public.") else "t.original"
        out = execute(cluster, f"""select case when
          (select coalesce(jsonb_agg(v order by v),'[]') from recovery_source,
           jsonb_array_elements(doc->'rows'->'{table}') v)
          = (select coalesce(jsonb_agg({value} order by {value}),'[]') from {table} t)
          then 'YAMAHA_MATCH' else 'MISMATCH' end;""", "compare " + table)
        if b"YAMAHA_MATCH" not in out:
            raise SystemExit("Row comparison failed for " + table)
    out = execute(cluster, """
        select case when
          (select count(*) from pg_class where relnamespace='public'::regnamespace
            and relkind='r' and relrowsecurity)=22
          and not exists(select from pg_trigger where tgenabled='D' and not tgisinternal)
          and not exists(select from pg_constraint where not convalidated and connamespace='public'::regnamespace)
          and (select last_value from public.service_notice_events_id_seq) =
              (select (doc->'sequence'->>'last_value')::bigint from recovery_source)
          and (select is_called from public.service_notice_events_id_seq) =
              (select (doc->'sequence'->>'is_called')::boolean from recovery_source)
          then 'YAMAHA_VERIFIED' else 'MISMATCH' end;
    """, "integrity check")
    if b"YAMAHA_VERIFIED" not in out:
        raise SystemExit("RLS, constraint, trigger or sequence check failed")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("archive", type=Path)
    parser.add_argument("sha256")
    args = parser.parse_args()
    start = time.monotonic()
    raw = decrypt(args.archive.resolve(), args.sha256)
    doc = json.loads(raw)
    expected = {"public." + t for t in TABLES}
    expected.update(["auth.users", "auth.identities", "supabase_migrations.schema_migrations"])
    if (doc["project"] != PROJECT or set(doc["public_tables"]) != set(TABLES)
            or set(doc["rows"]) != expected
            or not all(isinstance(rows, list) for rows in doc["rows"].values())):
        raise SystemExit("Wrong project or changed schema")
    if doc["mfa"] or doc["storage"] or len(doc["rows"]["supabase_migrations.schema_migrations"]) != 16:
        raise SystemExit("Backup scope changed. Review MFA, Storage and migrations.")
    print("Archive integrity passed", doc["utc"], "UTC", len(doc["public_tables"]), "tables")
    with tempfile.TemporaryDirectory(dir=VAULT, prefix="isolated-") as temp:
        cluster = Path(temp).resolve()
        if cluster.parent != VAULT.resolve() or not cluster.name.startswith("isolated-"):
            raise SystemExit("Unexpected scratch path")
        restore(cluster, raw)
    print("Verified 22 tables, Auth payloads, migration ledger, RLS and sequence.",
          "Temporary cluster removed.", round(time.monotonic() - start, 1), "seconds")


if __name__ == "__main__":
    main()
