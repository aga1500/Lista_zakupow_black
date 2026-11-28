\set ON_ERROR_STOP on
begin;
insert into auth.users(id, email) values ('10000000-0000-4000-8000-000000000004', 'lista-awaria@example.test');
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000004', true);
create function public.test_awaria_tworzenia_listy() returns trigger language plpgsql as $$
begin
  if new.nazwa = 'Drugi testowy' then
    if not exists (select 1 from public.produkty where kategoria_id = new.kategoria_id and nazwa = 'Pierwszy testowy') then raise exception 'Nie utworzono pierwszego produktu'; end if;
    raise exception 'syntetyczna awaria';
  end if;
  return new;
end $$;
create trigger test_awaria_tworzenia_listy before insert on public.produkty for each row execute function public.test_awaria_tworzenia_listy();
set local role authenticated;
do $$
declare dane jsonb := '[{"nazwa":"Kategoria testowa","produkty":["Pierwszy testowy","Drugi testowy"]}]'::jsonb;
begin
  begin
    perform public.utworz_liste_domyslna(dane);
    raise exception 'Brak oczekiwanej awarii';
  exception when raise_exception then
    if sqlerrm <> 'syntetyczna awaria' then raise; end if;
  end;
  if exists (select 1 from public.listy where wlasciciel=auth.uid()) then raise exception 'Pozostala czesciowa lista'; end if;
  if exists (select 1 from public.listy_domyslne where uzytkownik=auth.uid()) then raise exception 'Pozostal wybor domyslny'; end if;
end $$;
reset role;
do $$ begin
  if exists (select 1 from public.kategorie where nazwa='Kategoria testowa') or exists (select 1 from public.produkty where nazwa in ('Pierwszy testowy','Drugi testowy')) then raise exception 'Pozostaly kategorie lub produkty'; end if;
end $$;
drop trigger test_awaria_tworzenia_listy on public.produkty;
set local role authenticated;
do $$
declare lista uuid; dane jsonb := '[{"nazwa":"Kategoria testowa","produkty":["Pierwszy testowy","Drugi testowy"]}]'::jsonb;
begin
  lista := public.utworz_liste_domyslna(dane);
  if not exists (select 1 from public.listy_domyslne where uzytkownik=auth.uid() and lista_id=lista) then raise exception 'Brak wyboru domyslnego'; end if;
  if (select count(*) from public.kategorie k join public.produkty p on p.kategoria_id=k.id where k.lista_id=lista and k.nazwa='Kategoria testowa' and p.nazwa in ('Pierwszy testowy','Drugi testowy')) <> 2 then raise exception 'Niepelna lista po ponowieniu'; end if;
end $$;
rollback;
select 'TEST AWARII I PONOWIENIA TWORZENIA LISTY: OK' as wynik;
