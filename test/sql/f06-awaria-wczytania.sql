\set ON_ERROR_STOP on
begin;
insert into auth.users(id, email) values ('10000000-0000-4000-8000-000000000003', 'wczytanie-awaria@example.test');
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000003', true);
insert into public.listy(id, wlasciciel) values ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000003');
insert into public.kategorie(id, lista_id, nazwa) values ('30000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000003', 'Kategoria testowa');
insert into public.produkty(id, kategoria_id, nazwa, kolejnosc, wybrany, jednostka, ilosc, w_koszyku) values
  ('40000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000003', 'Pierwszy testowy', 1, true, 'szt.', 2, true),
  ('40000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000003', 'Drugi testowy', 2, true, 'kg', 0.5, false);
select public.zapisz_kopie_historii('20000000-0000-4000-8000-000000000003', '50000000-0000-4000-8000-000000000004', null);
create temp table stan_list as select * from public.listy where wlasciciel='10000000-0000-4000-8000-000000000003';
create temp table stan_kategorii as select * from public.kategorie where lista_id='20000000-0000-4000-8000-000000000003';
create temp table stan_produktow as select p.* from public.produkty p join stan_kategorii k on k.id=p.kategoria_id;
create temp table stan_historii as select * from public.historia_list where lista_id='20000000-0000-4000-8000-000000000003';
create function public.test_awaria_wczytania() returns trigger language plpgsql as $$ begin if new.nazwa='Drugi testowy' then if not exists (select 1 from public.produkty where kategoria_id=new.kategoria_id and nazwa='Pierwszy testowy') then raise exception 'Nie utworzono pierwszego produktu'; end if; raise exception 'syntetyczna awaria'; end if; return new; end $$;
create trigger test_awaria_wczytania before insert on public.produkty for each row execute function public.test_awaria_wczytania();
do $$
declare historia uuid; kopia uuid; ponownie uuid;
begin
  select id into historia from stan_historii;
  begin
    perform public.wczytaj_historie(historia, '50000000-0000-4000-8000-000000000005');
    raise exception 'Brak oczekiwanej awarii';
  exception when raise_exception then
    if sqlerrm <> 'syntetyczna awaria' then raise; end if;
  end;
  if (select count(*) from public.listy where wlasciciel='10000000-0000-4000-8000-000000000003') <> 1 then raise exception 'Pozostala czesciowa lista'; end if;
  if exists ((select * from stan_list except select * from public.listy where wlasciciel='10000000-0000-4000-8000-000000000003') union all (select * from public.listy where wlasciciel='10000000-0000-4000-8000-000000000003' except select * from stan_list)) then raise exception 'Lista zrodlowa ulegla zmianie'; end if;
  if exists ((select * from stan_kategorii except select * from public.kategorie where lista_id='20000000-0000-4000-8000-000000000003') union all (select * from public.kategorie where lista_id='20000000-0000-4000-8000-000000000003' except select * from stan_kategorii)) then raise exception 'Kategorie zrodlowe ulegly zmianie'; end if;
  if exists ((select * from stan_produktow except select p.* from public.produkty p join stan_kategorii k on k.id=p.kategoria_id) union all (select p.* from public.produkty p join stan_kategorii k on k.id=p.kategoria_id except select * from stan_produktow)) then raise exception 'Produkty zrodlowe ulegly zmianie'; end if;
  if exists ((select * from stan_historii except select * from public.historia_list where lista_id='20000000-0000-4000-8000-000000000003') union all (select * from public.historia_list where lista_id='20000000-0000-4000-8000-000000000003' except select * from stan_historii)) then raise exception 'Historia ulegla zmianie'; end if;
  if exists (select 1 from public.proby_wczytania_historii where operacja='50000000-0000-4000-8000-000000000005') then raise exception 'Zapisano nieudana probe'; end if;
  alter table public.produkty disable trigger test_awaria_wczytania;
  kopia := public.wczytaj_historie(historia, '50000000-0000-4000-8000-000000000005');
  ponownie := public.wczytaj_historie(historia, '50000000-0000-4000-8000-000000000005');
  if kopia is null or kopia <> ponownie or (select count(*) from public.listy where wlasciciel='10000000-0000-4000-8000-000000000003') <> 2 then raise exception 'Niepoprawne ponowienie'; end if;
  if (select count(*) from public.kategorie where lista_id=kopia and nazwa='Kategoria testowa') <> 1 then raise exception 'Brak kategorii kopii'; end if;
  if (select count(*) from public.produkty p join public.kategorie k on p.kategoria_id=k.id where k.lista_id=kopia and p.wybrany and not p.w_koszyku and ((p.nazwa='Pierwszy testowy' and p.ilosc=2 and p.jednostka='szt.') or (p.nazwa='Drugi testowy' and p.ilosc=0.5 and p.jednostka='kg'))) <> 2 then raise exception 'Niepoprawne produkty kopii'; end if;
  if not exists (select 1 from public.proby_wczytania_historii where operacja='50000000-0000-4000-8000-000000000005' and kopia_id=kopia and historia_id=historia) then raise exception 'Brak zapisu udanej proby'; end if;
end $$;
rollback;
select 'TEST AWARII I PONOWIENIA WCZYTANIA: OK' as wynik;
