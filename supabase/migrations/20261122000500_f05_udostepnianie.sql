create table public.uczestnicy_list (
  lista_id uuid not null references public.listy(id) on delete cascade,
  uzytkownik uuid not null references auth.users(id) on delete cascade,
  dolaczono timestamptz not null default now(),
  primary key (lista_id, uzytkownik)
);
create table public.profile_nazwy (
  uzytkownik uuid primary key references auth.users(id) on delete cascade,
  nazwa text not null check (length(trim(nazwa)) between 1 and 80)
);
create table public.zaproszenia_list (
  id uuid primary key default gen_random_uuid(),
  lista_id uuid not null references public.listy(id) on delete cascade,
  autor uuid not null references auth.users(id) on delete cascade,
  skrot text not null unique,
  utworzone timestamptz not null default now(),
  wykorzystane timestamptz,
  cofniete timestamptz
);
alter table public.uczestnicy_list enable row level security;
alter table public.profile_nazwy enable row level security;
alter table public.zaproszenia_list enable row level security;
revoke all on public.uczestnicy_list, public.profile_nazwy, public.zaproszenia_list from public, anon, authenticated;
grant select, insert, update on public.profile_nazwy to authenticated;
create policy wlasny_profil on public.profile_nazwy for all to authenticated
  using (uzytkownik = (select auth.uid())) with check (uzytkownik = (select auth.uid()));

create function public.ma_dostep_lista(wybrana_lista uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and exists (
    select 1 from public.listy l where l.id = wybrana_lista and
      (l.wlasciciel = auth.uid() or exists (select 1 from public.uczestnicy_list u where u.lista_id = l.id and u.uzytkownik = auth.uid()))
  )
$$;
revoke all on function public.ma_dostep_lista(uuid) from public, anon;
grant execute on function public.ma_dostep_lista(uuid) to authenticated;

drop policy wlasciciel_listy on public.listy;
create policy odczyt_listy on public.listy for select to authenticated using (public.ma_dostep_lista(id));
create policy tworzenie_listy on public.listy for insert to authenticated with check (wlasciciel = (select auth.uid()));
create policy zmiana_listy_wlasciciel on public.listy for update to authenticated using (wlasciciel = (select auth.uid())) with check (wlasciciel = (select auth.uid()));
create policy usuwanie_listy_wlasciciel on public.listy for delete to authenticated using (wlasciciel = (select auth.uid()));
drop policy wlasne_kategorie on public.kategorie;
create policy dostepne_kategorie on public.kategorie for all to authenticated
  using (public.ma_dostep_lista(lista_id)) with check (public.ma_dostep_lista(lista_id));
drop policy wlasne_produkty on public.produkty;
create policy dostepne_produkty on public.produkty for all to authenticated
  using (exists (select 1 from public.kategorie k where k.id = kategoria_id and public.ma_dostep_lista(k.lista_id)))
  with check (exists (select 1 from public.kategorie k where k.id = kategoria_id and public.ma_dostep_lista(k.lista_id)));

alter table public.listy_domyslne drop constraint listy_domyslne_uzytkownik_lista_id_fkey;
alter table public.listy_domyslne add constraint listy_domyslne_lista_fkey foreign key (lista_id) references public.listy(id) on delete cascade;
drop policy wlasna_domyslna on public.listy_domyslne;
create policy odczyt_domyslnej on public.listy_domyslne for select to authenticated using (uzytkownik = (select auth.uid()) and public.ma_dostep_lista(lista_id));
create policy zapis_domyslnej on public.listy_domyslne for insert to authenticated with check (uzytkownik = (select auth.uid()) and public.ma_dostep_lista(lista_id));
create policy zmiana_domyslnej on public.listy_domyslne for update to authenticated using (uzytkownik = (select auth.uid()) and public.ma_dostep_lista(lista_id)) with check (uzytkownik = (select auth.uid()) and public.ma_dostep_lista(lista_id));
create policy usuwanie_domyslnej on public.listy_domyslne for delete to authenticated using (uzytkownik = (select auth.uid()));

create function public.utworz_zaproszenie(wybrana_lista uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare kod text;
begin
  if not public.ma_dostep_lista(wybrana_lista) then raise exception 'Operacja niedostępna'; end if;
  kod := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  insert into public.zaproszenia_list(lista_id, autor, skrot) values (wybrana_lista, auth.uid(), encode(extensions.digest(kod, 'sha256'), 'hex'));
  return kod;
end $$;

create function public.przyjmij_zaproszenie(kod_zaproszenia text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare zap public.zaproszenia_list%rowtype;
begin
  if auth.uid() is null or kod_zaproszenia is null or length(kod_zaproszenia) <> 64 then raise exception 'Zaproszenie jest niedostępne'; end if;
  select * into zap from public.zaproszenia_list where skrot = encode(extensions.digest(kod_zaproszenia, 'sha256'), 'hex') and wykorzystane is null and cofniete is null for update;
  if not found or public.ma_dostep_lista(zap.lista_id) then raise exception 'Zaproszenie jest niedostępne'; end if;
  insert into public.uczestnicy_list(lista_id, uzytkownik) values (zap.lista_id, auth.uid());
  update public.zaproszenia_list set wykorzystane = now() where id = zap.id;
  return zap.lista_id;
end $$;

create function public.lista_uczestnikow(wybrana_lista uuid)
returns table(uzytkownik uuid, nazwa text, wlasciciel boolean)
language plpgsql security definer set search_path = '' as $$
begin
  if not public.ma_dostep_lista(wybrana_lista) then raise exception 'Operacja niedostępna'; end if;
  return query select l.wlasciciel, coalesce(p.nazwa, 'Uczestnik'), true from public.listy l left join public.profile_nazwy p on p.uzytkownik = l.wlasciciel where l.id = wybrana_lista
  union all select u.uzytkownik, coalesce(p.nazwa, 'Uczestnik'), false from public.uczestnicy_list u left join public.profile_nazwy p on p.uzytkownik = u.uzytkownik where u.lista_id = wybrana_lista;
end $$;

create function public.lista_zaproszen(wybrana_lista uuid)
returns table(id uuid, autor uuid, utworzone timestamptz)
language plpgsql security definer set search_path = '' as $$
begin
  if not public.ma_dostep_lista(wybrana_lista) then raise exception 'Operacja niedostępna'; end if;
  return query select z.id, z.autor, z.utworzone from public.zaproszenia_list z where z.lista_id = wybrana_lista and z.wykorzystane is null and z.cofniete is null and (z.autor = auth.uid() or exists (select 1 from public.listy l where l.id = wybrana_lista and l.wlasciciel = auth.uid()));
end $$;

create function public.cofnij_zaproszenie(zaproszenie_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare wykonano boolean;
begin
  update public.zaproszenia_list z set cofniete = now() where z.id = zaproszenie_id and z.wykorzystane is null and z.cofniete is null
    and public.ma_dostep_lista(z.lista_id) and (z.autor = auth.uid() or exists (select 1 from public.listy l where l.id = z.lista_id and l.wlasciciel = auth.uid())) returning true into wykonano;
  return coalesce(wykonano, false);
end $$;

create function public.odbierz_dostep(wybrana_lista uuid, uczestnik uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare wykonano boolean;
begin
  if not exists (select 1 from public.listy where id = wybrana_lista and wlasciciel = auth.uid()) then return false; end if;
  delete from public.uczestnicy_list where lista_id = wybrana_lista and uzytkownik = uczestnik returning true into wykonano;
  if coalesce(wykonano, false) then
    delete from public.listy_domyslne where lista_id = wybrana_lista and uzytkownik = uczestnik;
    update public.zaproszenia_list set cofniete = now() where lista_id = wybrana_lista and autor = uczestnik and wykorzystane is null and cofniete is null;
  end if;
  return coalesce(wykonano, false);
end $$;

revoke all on function public.utworz_zaproszenie(uuid), public.przyjmij_zaproszenie(text), public.lista_uczestnikow(uuid), public.lista_zaproszen(uuid), public.cofnij_zaproszenie(uuid), public.odbierz_dostep(uuid,uuid) from public, anon;
grant execute on function public.utworz_zaproszenie(uuid), public.przyjmij_zaproszenie(text), public.lista_uczestnikow(uuid), public.lista_zaproszen(uuid), public.cofnij_zaproszenie(uuid), public.odbierz_dostep(uuid,uuid) to authenticated;

create or replace function public.ustaw_koszyk(produkt_id uuid, oczekiwana_wersja bigint, nowy_stan boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
declare zapisano boolean;
begin
  if auth.uid() is null or nowy_stan is null then return false; end if;
  update public.produkty p set w_koszyku = nowy_stan, wersja = p.wersja + 1
  from public.kategorie k where p.id = produkt_id and p.kategoria_id = k.id
    and public.ma_dostep_lista(k.lista_id) and p.wybrany and p.wersja = oczekiwana_wersja returning true into zapisano;
  return coalesce(zapisano, false);
end $$;

create or replace function public.zapisz_produkt(produkt_id uuid, oczekiwana_wersja bigint, nowa_nazwa text, nowy_wybor boolean, nowa_jednostka text, nowa_ilosc numeric)
returns boolean language plpgsql security definer set search_path = '' as $$
declare zapisano boolean;
begin
  if auth.uid() is null then return false; end if;
  if nowa_nazwa is null or length(trim(nowa_nazwa)) not between 1 and 80 or nowy_wybor is null or nowa_ilosc is null or nowa_jednostka is null
    or not ((nowa_jednostka = 'szt.' and nowa_ilosc between 1 and 999 and nowa_ilosc = trunc(nowa_ilosc))
         or (nowa_jednostka = 'kg' and nowa_ilosc between 0.01 and 999.99 and nowa_ilosc * 100 = trunc(nowa_ilosc * 100))) then
    raise exception 'Nieprawidłowe dane produktu' using errcode = '22023';
  end if;
  update public.produkty p set nazwa = trim(nowa_nazwa), wybrany = nowy_wybor, jednostka = nowa_jednostka,
    ilosc = nowa_ilosc, w_koszyku = case when nowy_wybor then p.w_koszyku else false end, wersja = p.wersja + 1
  from public.kategorie k where p.id = produkt_id and p.kategoria_id = k.id
    and public.ma_dostep_lista(k.lista_id) and p.wersja = oczekiwana_wersja returning true into zapisano;
  return coalesce(zapisano, false);
end $$;
