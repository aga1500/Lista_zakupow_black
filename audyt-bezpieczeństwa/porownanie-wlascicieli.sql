-- Wyłącznie metadane. Wyzwalacz rls_auto_enable jest sprawdzany oddzielnie.
with funkcje as (
  select p.proname, pg_get_function_identity_arguments(p.oid) as argumenty,
    jsonb_build_array(p.proname, pg_get_function_identity_arguments(p.oid),
      pg_get_userbyid(p.proowner), p.proconfig)::text as opis
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.prokind = 'f'
    and p.proname <> 'rls_auto_enable'
), obiekty as (
  select c.relkind
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('v', 'm', 'S')
)
select (select count(*) from funkcje) as liczba_funkcji,
  (select md5(coalesce(string_agg(opis, E'\n' order by proname, argumenty), '')) from funkcje) as odcisk_ustawien,
  (select count(*) from obiekty where relkind in ('v', 'm')) as widoki,
  (select count(*) from obiekty where relkind = 'S') as sekwencje;
