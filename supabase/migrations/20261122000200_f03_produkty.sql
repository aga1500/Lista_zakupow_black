alter table public.produkty
  add column wybrany boolean not null default false,
  add column jednostka text not null default 'szt.',
  add column ilosc numeric not null default 1,
  add column wersja bigint not null default 1,
  add constraint produkty_ilosc_poprawna check (
    (jednostka = 'szt.' and ilosc between 1 and 999 and ilosc = trunc(ilosc)) or
    (jednostka = 'kg' and ilosc between 0.01 and 999.99 and ilosc * 100 = trunc(ilosc * 100))
  );

-- Każda edycja przechodzi przez warunkowy zapis; bezpośredni UPDATE omijałby kontrolę wersji.
revoke update on public.produkty from authenticated;

create function public.zapisz_produkt(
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
      ilosc = nowa_ilosc, wersja = p.wersja + 1
  from public.kategorie k, public.listy l
  where p.id = produkt_id and p.kategoria_id = k.id and k.lista_id = l.id
    and l.wlasciciel = auth.uid() and p.wersja = oczekiwana_wersja
  returning true into zapisano;
  return coalesce(zapisano, false);
end $$;
revoke all on function public.zapisz_produkt(uuid, bigint, text, boolean, text, numeric) from public, anon;
grant execute on function public.zapisz_produkt(uuid, bigint, text, boolean, text, numeric) to authenticated;
