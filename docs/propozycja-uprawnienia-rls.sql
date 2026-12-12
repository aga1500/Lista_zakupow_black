-- PROPOZYCJA DO PRZEGLĄDU. Nie uruchamiać przed sprawdzeniem definicji
-- wyzwalacza w projekcie.
-- Ogranicza tylko wywoływanie jednej funkcji; nie usuwa wyzwalacza.
begin;
do $$
declare liczba integer;
begin
  select count(*) into liczba
  from pg_catalog.pg_proc p
  join pg_catalog.pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.proname = 'rls_auto_enable'
    and p.pronargs = 0 and p.prorettype = 'pg_catalog.event_trigger'::regtype
    and exists (select 1 from pg_catalog.pg_event_trigger e where e.evtfoid = p.oid);
  if liczba <> 1 then
    raise exception 'Nie znaleziono oczekiwanej funkcji wyzwalacza';
  end if;
end $$;
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
do $$
begin
  if has_function_privilege('anon', 'public.rls_auto_enable()', 'EXECUTE')
     or has_function_privilege('authenticated', 'public.rls_auto_enable()', 'EXECUTE') then
    raise exception 'Pozostało uprawnienie EXECUTE; transakcja zostanie wycofana';
  end if;
end $$;
commit;
