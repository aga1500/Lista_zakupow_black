alter table public.produkty add column w_koszyku boolean not null default false;

create function public.ustaw_koszyk(produkt_id uuid, oczekiwana_wersja bigint, nowy_stan boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
declare zapisano boolean;
begin
  if auth.uid() is null or nowy_stan is null then return false; end if;
  update public.produkty p
  set w_koszyku = nowy_stan, wersja = p.wersja + 1
  from public.kategorie k, public.listy l
  where p.id = produkt_id and p.kategoria_id = k.id and k.lista_id = l.id
    and l.wlasciciel = auth.uid() and p.wybrany and p.wersja = oczekiwana_wersja
  returning true into zapisano;
  return coalesce(zapisano, false);
end $$;
revoke all on function public.ustaw_koszyk(uuid, bigint, boolean) from public, anon;
grant execute on function public.ustaw_koszyk(uuid, bigint, boolean) to authenticated;

create or replace function public.zapisz_produkt(
  produkt_id uuid, oczekiwana_wersja bigint, nowa_nazwa text,
  nowy_wybor boolean, nowa_jednostka text, nowa_ilosc numeric
) returns boolean language plpgsql security definer set search_path = '' as $$
declare zapisano boolean;
begin
  if auth.uid() is null then return false; end if;
  if nowa_nazwa is null or length(trim(nowa_nazwa)) not between 1 and 80
     or nowy_wybor is null or nowa_ilosc is null or nowa_jednostka is null
     or not ((nowa_jednostka = 'szt.' and nowa_ilosc between 1 and 999 and nowa_ilosc = trunc(nowa_ilosc))
          or (nowa_jednostka = 'kg' and nowa_ilosc between 0.01 and 999.99 and nowa_ilosc * 100 = trunc(nowa_ilosc * 100))) then
    raise exception 'Nieprawidłowe dane produktu' using errcode = '22023';
  end if;
  update public.produkty p
  set nazwa = trim(nowa_nazwa), wybrany = nowy_wybor, jednostka = nowa_jednostka,
      ilosc = nowa_ilosc, w_koszyku = case when nowy_wybor then p.w_koszyku else false end,
      wersja = p.wersja + 1
  from public.kategorie k, public.listy l
  where p.id = produkt_id and p.kategoria_id = k.id and k.lista_id = l.id
    and l.wlasciciel = auth.uid() and p.wersja = oczekiwana_wersja
  returning true into zapisano;
  return coalesce(zapisano, false);
end $$;
