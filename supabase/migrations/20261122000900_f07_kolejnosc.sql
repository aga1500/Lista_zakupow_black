alter table public.listy add column wersja_kolejnosci bigint not null default 1;
alter table public.kategorie add column wersja_kolejnosci bigint not null default 1;

-- Istniejące remisy pozycji otrzymują stabilną, jednoznaczną kolejność.
with pozycje as (select id, row_number() over (partition by lista_id order by kolejnosc, id) - 1 as n from public.kategorie)
update public.kategorie k set kolejnosc = p.n from pozycje p where p.id = k.id;
with pozycje as (select id, row_number() over (partition by kategoria_id order by kolejnosc, id) - 1 as n from public.produkty)
update public.produkty p set kolejnosc = x.n, wersja = p.wersja + 1 from pozycje x where x.id = p.id;

-- Zmiany struktury również unieważniają wersję właściwej kolejności.
create function public.zmiana_zakresu_kategorii() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.listy set wersja_kolejnosci = wersja_kolejnosci + 1 where id = coalesce(new.lista_id, old.lista_id);
  return null;
end $$;
create trigger kolejnosc_kategorii_zakres after insert or delete on public.kategorie
for each row execute function public.zmiana_zakresu_kategorii();

create function public.zmiana_zakresu_produktow() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.kategorie set wersja_kolejnosci = wersja_kolejnosci + 1 where id = coalesce(new.kategoria_id, old.kategoria_id);
  return null;
end $$;
create trigger kolejnosc_produktow_zakres after insert or delete on public.produkty
for each row execute function public.zmiana_zakresu_produktow();
revoke all on function public.zmiana_zakresu_kategorii(), public.zmiana_zakresu_produktow() from public, anon, authenticated;

-- Żaden klient nie może obejść kontroli wersji przez bezpośredni UPDATE.
revoke update on public.kategorie, public.listy from authenticated;

create function public.ustaw_kolejnosc_kategorii(wybrana_lista uuid, oczekiwana_wersja bigint, kolejnosc_id uuid[])
returns jsonb language plpgsql security definer set search_path = '' as $$
declare obecna bigint; liczba integer;
begin
  if not public.ma_dostep_lista(wybrana_lista) then raise exception 'Operacja niedostępna'; end if;
  select wersja_kolejnosci into obecna from public.listy where id = wybrana_lista for update;
  if not public.ma_dostep_lista(wybrana_lista) then raise exception 'Operacja niedostępna'; end if;
  if obecna is distinct from oczekiwana_wersja then return jsonb_build_object('status', 'konflikt', 'wersja', obecna); end if;
  select count(*) into liczba from public.kategorie where lista_id = wybrana_lista;
  if kolejnosc_id is null or cardinality(kolejnosc_id) <> liczba
     or (select count(distinct x) from unnest(kolejnosc_id) x) <> liczba
     or exists (select id from public.kategorie where lista_id = wybrana_lista except select unnest(kolejnosc_id)) then
    return jsonb_build_object('status', 'zmieniony_zakres');
  end if;
  update public.kategorie k set kolejnosc = x.pozycja - 1 from unnest(kolejnosc_id) with ordinality x(id, pozycja) where k.id = x.id and k.lista_id = wybrana_lista;
  update public.listy set wersja_kolejnosci = wersja_kolejnosci + 1 where id = wybrana_lista returning wersja_kolejnosci into obecna;
  return jsonb_build_object('status', 'zapisano', 'wersja', obecna);
end $$;

create function public.ustaw_kolejnosc_produktow(wybrana_kategoria uuid, oczekiwana_wersja bigint, kolejnosc_id uuid[])
returns jsonb language plpgsql security definer set search_path = '' as $$
declare obecna bigint; liczba integer; lista uuid;
begin
  select lista_id into lista from public.kategorie where id = wybrana_kategoria;
  if lista is null or not public.ma_dostep_lista(lista) then raise exception 'Operacja niedostępna'; end if;
  perform 1 from public.listy where id = lista for update;
  select wersja_kolejnosci into obecna from public.kategorie where id = wybrana_kategoria and lista_id = lista for update;
  if obecna is null or not public.ma_dostep_lista(lista) then raise exception 'Operacja niedostępna'; end if;
  if obecna is distinct from oczekiwana_wersja then return jsonb_build_object('status', 'konflikt', 'wersja', obecna); end if;
  select count(*) into liczba from public.produkty where kategoria_id = wybrana_kategoria;
  if kolejnosc_id is null or cardinality(kolejnosc_id) <> liczba
     or (select count(distinct x) from unnest(kolejnosc_id) x) <> liczba
     or exists (select id from public.produkty where kategoria_id = wybrana_kategoria except select unnest(kolejnosc_id)) then
    return jsonb_build_object('status', 'zmieniony_zakres');
  end if;
  update public.produkty p set kolejnosc = x.pozycja - 1
    from unnest(kolejnosc_id) with ordinality x(id, pozycja) where p.id = x.id and p.kategoria_id = wybrana_kategoria;
  update public.kategorie set wersja_kolejnosci = wersja_kolejnosci + 1 where id = wybrana_kategoria returning wersja_kolejnosci into obecna;
  return jsonb_build_object('status', 'zapisano', 'wersja', obecna);
end $$;
revoke all on function public.ustaw_kolejnosc_kategorii(uuid,bigint,uuid[]), public.ustaw_kolejnosc_produktow(uuid,bigint,uuid[]) from public, anon;
grant execute on function public.ustaw_kolejnosc_kategorii(uuid,bigint,uuid[]), public.ustaw_kolejnosc_produktow(uuid,bigint,uuid[]) to authenticated;
