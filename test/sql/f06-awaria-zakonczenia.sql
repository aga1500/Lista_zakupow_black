\set ON_ERROR_STOP on
begin;
insert into auth.users(id, email) values ('10000000-0000-4000-8000-000000000001', 'rollback@example.test');
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
insert into public.listy(id, wlasciciel) values ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001');
insert into public.kategorie(id, lista_id, nazwa) values ('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'Kategoria testowa');
insert into public.produkty(id, kategoria_id, nazwa, wybrany, w_koszyku) values ('40000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', 'Produkt testowy', true, true);
select public.zakoncz_zakupy('20000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', false);
update public.produkty set w_koszyku = true where id = '40000000-0000-4000-8000-000000000001';
create temp table stan_przed as select h.id, h.dane, h.numer, p.wersja from public.historia_list h cross join public.produkty p where h.lista_id = '20000000-0000-4000-8000-000000000001' and h.rodzaj = 'ostatnia' and p.id = '40000000-0000-4000-8000-000000000001';
create function public.test_awaria_koszyka() returns trigger language plpgsql as $$ begin if old.w_koszyku and not new.w_koszyku then raise exception 'syntetyczna awaria'; end if; return new; end $$;
create trigger test_awaria_koszyka before update on public.produkty for each row execute function public.test_awaria_koszyka();
do $$
declare wynik jsonb;
begin
  begin
    perform public.zakoncz_zakupy('20000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000002', false);
    raise exception 'Brak oczekiwanej awarii';
  exception when raise_exception then
    if sqlerrm <> 'syntetyczna awaria' then raise; end if;
  end;
  if not exists (select 1 from stan_przed s join public.historia_list h on h.id=s.id and h.dane=s.dane and h.numer=s.numer join public.historia_liczniki l on l.lista_id=h.lista_id and l.dzien=h.dzien and l.numer=s.numer join public.produkty p on p.id='40000000-0000-4000-8000-000000000001' and p.w_koszyku and p.wersja=s.wersja) then raise exception 'Stan po awarii nie zostal wycofany'; end if;
  if (select count(*) from public.historia_list where lista_id='20000000-0000-4000-8000-000000000001') <> 1 then raise exception 'Niepoprawna liczba wpisow po awarii'; end if;
  if exists (select 1 from public.proby_zakonczenia_zakupow where operacja='50000000-0000-4000-8000-000000000002') then raise exception 'Zapisano nieudana probe'; end if;
  alter table public.produkty disable trigger test_awaria_koszyka;
  wynik := public.zakoncz_zakupy('20000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000002', false);
  if wynik->>'status' <> 'zakonczono' then raise exception 'Ponowienie nie zakonczylo zakupow'; end if;
  if (select count(*) from public.historia_list where lista_id='20000000-0000-4000-8000-000000000001') <> 1 or (select w_koszyku from public.produkty where id='40000000-0000-4000-8000-000000000001') then raise exception 'Niepoprawny stan po ponowieniu'; end if;
  if not exists (select 1 from public.proby_zakonczenia_zakupow where operacja='50000000-0000-4000-8000-000000000002' and historia_id=(wynik->>'id')::uuid) then raise exception 'Brak zapisu udanej proby'; end if;
end $$;
rollback;
select 'TEST WYCOFANIA I PONOWIENIA: OK' as wynik;
