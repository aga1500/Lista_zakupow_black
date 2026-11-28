\set ON_ERROR_STOP on
begin;
insert into auth.users(id, email) values ('10000000-0000-4000-8000-000000000002', 'kopia-awaria@example.test');
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
insert into public.listy(id, wlasciciel) values ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002');
insert into public.kategorie(id, lista_id, nazwa) values ('30000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002', 'Kategoria testowa');
insert into public.produkty(id, kategoria_id, nazwa, wybrany, w_koszyku) values ('40000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000002', 'Produkt testowy', true, true);
do $$ declare i integer; wynik jsonb; begin
  perform public.zakoncz_zakupy('20000000-0000-4000-8000-000000000002', gen_random_uuid(), false);
  for i in 1..5 loop
    wynik := public.zapisz_kopie_historii('20000000-0000-4000-8000-000000000002', gen_random_uuid(), null);
    if wynik->>'status' <> 'zapisano' then raise exception 'Nie przygotowano kopii'; end if;
  end loop;
end $$;
create temp table stan_historii as select * from public.historia_list where lista_id='20000000-0000-4000-8000-000000000002';
create temp table stan_licznika as select * from public.historia_liczniki where lista_id='20000000-0000-4000-8000-000000000002';
create temp table stan_produktu as select * from public.produkty where id='40000000-0000-4000-8000-000000000002';
create function public.test_awaria_kopii() returns trigger language plpgsql as $$ begin if new.rodzaj='zapisana' then raise exception 'syntetyczna awaria'; end if; return new; end $$;
create trigger test_awaria_kopii before insert on public.historia_list for each row execute function public.test_awaria_kopii();
do $$
declare najstarsza uuid; wynik jsonb; ponownie jsonb;
begin
  select id into najstarsza from stan_historii where rodzaj='zapisana' order by utworzono, id limit 1;
  begin
    perform public.zapisz_kopie_historii('20000000-0000-4000-8000-000000000002', '50000000-0000-4000-8000-000000000003', najstarsza);
    raise exception 'Brak oczekiwanej awarii';
  exception when raise_exception then
    if sqlerrm <> 'syntetyczna awaria' then raise; end if;
  end;
  if exists ((select * from stan_historii except select * from public.historia_list where lista_id='20000000-0000-4000-8000-000000000002') union all (select * from public.historia_list where lista_id='20000000-0000-4000-8000-000000000002' except select * from stan_historii)) then raise exception 'Historia zmienila sie po awarii'; end if;
  if exists ((select * from stan_licznika except select * from public.historia_liczniki where lista_id='20000000-0000-4000-8000-000000000002') union all (select * from public.historia_liczniki where lista_id='20000000-0000-4000-8000-000000000002' except select * from stan_licznika)) then raise exception 'Licznik zmienil sie po awarii'; end if;
  if exists ((select * from stan_produktu except select * from public.produkty where id='40000000-0000-4000-8000-000000000002') union all (select * from public.produkty where id='40000000-0000-4000-8000-000000000002' except select * from stan_produktu)) then raise exception 'Produkt zmienil sie po awarii'; end if;
  if exists (select 1 from public.proby_zapisu_historii where operacja='50000000-0000-4000-8000-000000000003') then raise exception 'Zapisano nieudana probe'; end if;
  alter table public.historia_list disable trigger test_awaria_kopii;
  wynik := public.zapisz_kopie_historii('20000000-0000-4000-8000-000000000002', '50000000-0000-4000-8000-000000000003', najstarsza);
  ponownie := public.zapisz_kopie_historii('20000000-0000-4000-8000-000000000002', '50000000-0000-4000-8000-000000000003', najstarsza);
  if wynik->>'status' <> 'zapisano' or wynik <> ponownie then raise exception 'Niepoprawne ponowienie'; end if;
  if (select count(*) from public.historia_list where lista_id='20000000-0000-4000-8000-000000000002' and rodzaj='zapisana') <> 5 or exists (select 1 from public.historia_list where id=najstarsza) then raise exception 'Niepoprawne zastapienie najstarszej kopii'; end if;
  if (select count(*) from stan_historii s join public.historia_list h using (id) where s.rodzaj='zapisana' and s.id<>najstarsza and s.dane=h.dane and s.numer=h.numer) <> 4 then raise exception 'Pozostale kopie ulegly zmianie'; end if;
  if not exists (select 1 from stan_historii s join public.historia_list h on h.id=s.id and h.dane=s.dane and h.numer=s.numer where s.rodzaj='ostatnia') then raise exception 'Ostatnia lista ulegla zmianie'; end if;
  if not exists (select 1 from public.proby_zapisu_historii where operacja='50000000-0000-4000-8000-000000000003' and kopia_id=(wynik->>'id')::uuid) then raise exception 'Brak zapisu udanej proby'; end if;
end $$;
rollback;
select 'TEST AWARII I PONOWIENIA KOPII: OK' as wynik;
