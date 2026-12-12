-- Odczyt wyłącznie metadanych polityk i efektywnych uprawnień tabel.
with polityki as (
  select tablename, policyname,
    jsonb_build_array(tablename, policyname, permissive, roles, cmd, qual, with_check)::text as opis
  from pg_policies where schemaname = 'public'
), prawa as (
  select c.relname,
    jsonb_build_array(c.relname, c.relrowsecurity, c.relforcerowsecurity,
      has_table_privilege('authenticated', c.oid, 'SELECT'),
      has_table_privilege('authenticated', c.oid, 'INSERT'),
      has_table_privilege('authenticated', c.oid, 'UPDATE'),
      has_table_privilege('authenticated', c.oid, 'DELETE'),
      has_table_privilege('authenticated', c.oid, 'TRUNCATE'),
      has_table_privilege('authenticated', c.oid, 'REFERENCES'),
      has_table_privilege('authenticated', c.oid, 'TRIGGER'))::text as opis
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r', 'p')
)
select
  (select count(*) from polityki) as liczba_polityk,
  (select md5(coalesce(string_agg(opis, E'\n' order by tablename, policyname), '')) from polityki) as odcisk_polityk,
  (select count(*) from prawa) as liczba_tabel,
  (select md5(coalesce(string_agg(opis, E'\n' order by relname), '')) from prawa) as odcisk_praw_zalogowanych;
