-- Odczyt metadanych funkcji, bez zawartości list i kont.
-- Wyzwalacz rls_auto_enable został sprawdzony osobno i nie jest migracją aplikacji.
with funkcje as (
  select p.proname, pg_get_function_identity_arguments(p.oid) as argumenty,
    jsonb_build_array(
      p.proname, pg_get_function_identity_arguments(p.oid), p.prosecdef,
      has_function_privilege('anon', p.oid, 'EXECUTE'),
      has_function_privilege('authenticated', p.oid, 'EXECUTE')
    )::text as opis
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.prokind = 'f'
    and p.proname <> 'rls_auto_enable'
)
select count(*) as liczba_funkcji,
  md5(coalesce(string_agg(opis, E'\n' order by proname, argumenty), '')) as odcisk_uprawnien
from funkcje;
