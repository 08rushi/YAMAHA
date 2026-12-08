-- Owner-only customer search RPC, called by a guarded server action with the service key.

create function public.owner_search_customers(p_query text, p_page bigint)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $function$
  with input as (
    select pg_catalog.btrim(p_query) as term
  ), filtered as not materialized (
    select up.id, up.full_name, up.email, up.phone, up.is_active, up.created_at
    from public.user_profiles as up
    cross join input
    where up.role = 'customer'
      and (
        input.term = ''
        or pg_catalog.strpos(pg_catalog.lower(coalesce(up.full_name, '')), pg_catalog.lower(input.term)) > 0
        or pg_catalog.strpos(pg_catalog.lower(up.email), pg_catalog.lower(input.term)) > 0
        or pg_catalog.strpos(pg_catalog.lower(coalesce(up.phone, '')), pg_catalog.lower(input.term)) > 0
      )
  )
  select pg_catalog.jsonb_build_object(
    'items', coalesce((
      select pg_catalog.jsonb_agg(pg_catalog.to_jsonb(page_rows) order by page_rows.created_at desc, page_rows.id desc)
      from (
        select id, full_name, email, phone, is_active, created_at
        from filtered
        order by created_at desc, id desc
        limit 25 offset ((p_page - 1) * 25)
      ) as page_rows
    ), '[]'::jsonb),
    'totalCount', (select pg_catalog.count(*) from filtered)
  );
$function$;

revoke execute on function public.owner_search_customers(text, bigint) from public, anon, authenticated;
grant execute on function public.owner_search_customers(text, bigint) to service_role;
