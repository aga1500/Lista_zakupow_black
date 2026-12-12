-- Wyłącznie lokalna, odizolowana baza testowa; cała próba jest wycofywana.
begin;
insert into auth.users(id, email) values
 ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'f00-wlasciciel@example.test'),
 ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'f00-uczestnik@example.test'),
 ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'f00-obcy@example.test');
insert into public.listy(id, wlasciciel) values
 ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
insert into public.uczestnicy_list(lista_id, uzytkownik) values
 ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
do $$
declare nazwa text;
begin
  foreach nazwa in array array['ma_dostep_lista(uuid)', 'lista_uczestnikow(uuid)', 'lista_zaproszen(uuid)', 'utworz_zaproszenie_do_wyslania(uuid)'] loop
    if has_function_privilege('anon', 'public.' || nazwa, 'EXECUTE') then
      raise exception 'Rola anon może uruchomić %', nazwa;
    end if;
  end loop;
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', true);
do $$ begin
  if not public.ma_dostep_lista('dddddddd-dddd-4ddd-8ddd-dddddddddddd') then raise exception 'Brak dostępu właściciela'; end if;
  perform * from public.lista_uczestnikow('dddddddd-dddd-4ddd-8ddd-dddddddddddd');
  perform * from public.lista_zaproszen('dddddddd-dddd-4ddd-8ddd-dddddddddddd');
end $$;
select set_config('request.jwt.claim.sub', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', true);
do $$
declare nazwa text; odmowa boolean;
begin
  if public.ma_dostep_lista('dddddddd-dddd-4ddd-8ddd-dddddddddddd') then raise exception 'Obce konto uzyskało dostęp'; end if;
  foreach nazwa in array array['lista_uczestnikow', 'lista_zaproszen', 'utworz_zaproszenie_do_wyslania'] loop
    odmowa := false;
    begin execute format('select * from public.%I($1)', nazwa) using 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid;
    exception when others then odmowa := true; end;
    if not odmowa then raise exception 'Obce konto wykonało %', nazwa; end if;
  end loop;
end $$;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', true);
select public.odbierz_dostep('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
select set_config('request.jwt.claim.sub', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', true);
do $$
declare nazwa text; odmowa boolean;
begin
  if public.ma_dostep_lista('dddddddd-dddd-4ddd-8ddd-dddddddddddd') then raise exception 'Konto nadal ma dostęp'; end if;
  foreach nazwa in array array['lista_uczestnikow', 'lista_zaproszen', 'utworz_zaproszenie_do_wyslania'] loop
    odmowa := false;
    begin execute format('select * from public.%I($1)', nazwa) using 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'::uuid;
    exception when others then odmowa := true; end;
    if not odmowa then raise exception 'Konto po odebraniu dostępu wykonało %', nazwa; end if;
  end loop;
end $$;
rollback;
