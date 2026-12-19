"""Build a SELECT for the signed-in Supabase SQL editor. No database client."""
import base64
import hashlib
import os
from pathlib import Path

PROJECT = "ckbqnhgvdbakwdpveepe"
TABLES = "app_roles user_profiles content_articles showroom_settings vehicle_inventory sales_leads customer_vehicles service_appointments customer_records workshop_job_cards spare_parts job_card_parts finance_applications invoice_counters invoices invoice_items payments invoice_reviews service_notice_events service_reminder_preferences owner_audit_events public_request_rate_limits".split()
KEY = Path(os.environ["APPDATA"]) / "YamahaRecovery" / "recipient-v2.gpg"


def statement():
    key = KEY.read_bytes()
    recipient = base64.b64encode(key).decode("ascii")
    digest = hashlib.sha256(key).hexdigest()
    if digest != "7efe8c097f55886d29f75c10926293492c73e0c24916e5d3aece751245439cfe":
        raise SystemExit("Unexpected encryption recipient. Verify the public key before export.")
    rows = ",\n".join(
        f"'{name}',(select coalesce(jsonb_agg(to_jsonb(t)),'[]') from {name} t)"
        for name in [*("public." + t for t in TABLES), "auth.users", "auth.identities",
                     "supabase_migrations.schema_migrations"]
    )
    return f"""select 'yamaha1_' || encode(extensions.pgp_pub_encrypt(
jsonb_build_object('project','{PROJECT}','utc',statement_timestamp() at time zone 'UTC',
'server',current_setting('server_version'),'rows',jsonb_build_object({rows}),
'sequence',(select jsonb_build_object('last_value',last_value,'is_called',is_called) from public.service_notice_events_id_seq),
'public_tables',(select jsonb_agg(tablename) from pg_tables where schemaname='public'),
'functions',(select jsonb_agg(pg_get_functiondef(oid)) from pg_proc
 where pronamespace='public'::regnamespace and prokind='f'),
'policies',(select jsonb_agg(to_jsonb(p)) from pg_policies p where schemaname='public'),
'columns',(select jsonb_agg(to_jsonb(c)) from information_schema.columns c
 where table_schema='public' or (table_schema='auth' and table_name in ('users','identities'))),
'indexes',(select jsonb_agg(to_jsonb(i)) from pg_indexes i where schemaname='public'),
'constraints',(select jsonb_agg(jsonb_build_array(conrelid::regclass::text,conname,pg_get_constraintdef(oid)))
 from pg_constraint where connamespace='public'::regnamespace),
'triggers',(select jsonb_agg(pg_get_triggerdef(t.oid)) from pg_trigger t join pg_class c on c.oid=t.tgrelid
 where c.relnamespace='public'::regnamespace and not t.tgisinternal),
'mfa',(select count(*) from auth.mfa_factors),'storage',(select count(*) from storage.objects))::text,
k,'cipher-algo=aes256,compress-algo=1,unicode-mode=1'),'hex') as yamaha_encrypted
from (select decode('{recipient}','base64') as k) recipient
where encode(sha256(k),'hex')='{digest}'"""


if __name__ == "__main__":
    print(statement())
