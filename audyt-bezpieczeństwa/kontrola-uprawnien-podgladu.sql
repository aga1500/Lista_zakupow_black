-- Odczyt metadanych: wynik nie zawiera zawartości tabel ani danych kont.
with funkcje as (
  select p.oid
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.prosecdef
), tabele as (
  select c.oid, c.relrowsecurity
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r', 'p')
)
select
  (select count(*) from funkcje) as funkcje_uprzywilejowane,
  (select count(*) from funkcje where has_function_privilege('anon', oid, 'EXECUTE')) as funkcje_dostepne_anon,
  (select count(*) from tabele) as tabele,
  (select count(*) from tabele where not relrowsecurity) as tabele_bez_rls,
  (select count(*) from tabele where
    has_table_privilege('anon', oid, 'SELECT') or
    has_table_privilege('anon', oid, 'INSERT') or
    has_table_privilege('anon', oid, 'UPDATE') or
    has_table_privilege('anon', oid, 'DELETE') or
    has_table_privilege('anon', oid, 'TRUNCATE') or
    has_table_privilege('anon', oid, 'REFERENCES') or
    has_table_privilege('anon', oid, 'TRIGGER')) as tabele_z_prawami_anon;
