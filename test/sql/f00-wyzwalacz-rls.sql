-- Uruchamiać wyłącznie w odizolowanej, fikcyjnej bazie jako administrator.
-- Odtwarza typowy wyzwalacz zdarzeń RLS, nie definicję zdalnego projektu.
begin;
create schema test_rls_zdarzenia;
create function test_rls_zdarzenia.wlacz_rls() returns event_trigger
language plpgsql security definer set search_path = pg_catalog as $$
declare cmd record;
begin
  for cmd in select * from pg_event_trigger_ddl_commands()
    where command_tag = 'CREATE TABLE' and object_type = 'table'
      and schema_name = 'test_rls_zdarzenia'
  loop
    execute format('alter table %s enable row level security', cmd.object_identity);
  end loop;
end $$;
create event trigger test_rls_zdarzenia_trigger on ddl_command_end
  when tag in ('CREATE TABLE') execute function test_rls_zdarzenia.wlacz_rls();
grant execute on function test_rls_zdarzenia.wlacz_rls() to anon, authenticated;
revoke execute on function test_rls_zdarzenia.wlacz_rls() from public, anon, authenticated;
do $$
begin
  if has_function_privilege('anon', 'test_rls_zdarzenia.wlacz_rls()', 'execute')
     or has_function_privilege('authenticated', 'test_rls_zdarzenia.wlacz_rls()', 'execute') then
    raise exception 'Pozostało niepożądane uprawnienie EXECUTE';
  end if;
end $$;
create table test_rls_zdarzenia.probna (id integer);
do $$
begin
  if not (select relrowsecurity from pg_class where oid = 'test_rls_zdarzenia.probna'::regclass) then
    raise exception 'Wyzwalacz nie włączył RLS';
  end if;
end $$;
rollback;
