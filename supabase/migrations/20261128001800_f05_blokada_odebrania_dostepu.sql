-- Odebranie dostępu oraz edycja produktu i koszyka używają tej samej blokady listy.
-- Sprawdzenie uprawnień następuje po jej uzyskaniu, w osobnym zapytaniu.
create or replace function public.odbierz_dostep(wybrana_lista uuid, uczestnik uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare wykonano boolean;
begin
  if not exists (select 1 from public.listy where id = wybrana_lista and wlasciciel = auth.uid()) then return false; end if;
  perform 1 from public.listy where id = wybrana_lista for update;
  if not exists (select 1 from public.listy where id = wybrana_lista and wlasciciel = auth.uid()) then return false; end if;
  delete from public.uczestnicy_list where lista_id = wybrana_lista and uzytkownik = uczestnik returning true into wykonano;
  if coalesce(wykonano, false) then
    delete from public.listy_domyslne where lista_id = wybrana_lista and uzytkownik = uczestnik;
    update public.zaproszenia_list set cofniete = now() where lista_id = wybrana_lista and autor = uczestnik and wykorzystane is null and cofniete is null;
  end if;
  return coalesce(wykonano, false);
end $$;

-- Bezpośrednie INSERT/DELETE też muszą uzgodnić się z odebraniem dostępu.
-- Kaskadowe usuwanie dzieci wykonuje autoryzowana operacja na rodzicu.
create function public.zablokuj_dostep_do_elementu() returns trigger
language plpgsql security definer set search_path = '' as $$
declare lista uuid; kategoria uuid;
begin
  if tg_op = 'DELETE' and pg_catalog.pg_trigger_depth() > 1 then return old; end if;
  if tg_table_name = 'listy_domyslne' then
    lista := new.lista_id;
  elsif tg_table_name = 'kategorie' then
    if tg_op = 'DELETE' then lista := old.lista_id; else lista := new.lista_id; end if;
  else
    if tg_op = 'DELETE' then kategoria := old.kategoria_id; else kategoria := new.kategoria_id; end if;
    select lista_id into lista from public.kategorie where id = kategoria;
  end if;
  if lista is null or not public.ma_dostep_lista(lista) then raise exception 'Operacja niedostępna'; end if;
  perform 1 from public.listy where id = lista for update;
  if not public.ma_dostep_lista(lista) then raise exception 'Operacja niedostępna'; end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
revoke all on function public.zablokuj_dostep_do_elementu() from public, anon, authenticated;
create trigger blokuj_dostep_kategorie before insert or delete on public.kategorie
  for each row execute function public.zablokuj_dostep_do_elementu();
create trigger blokuj_dostep_produkty before insert or delete on public.produkty
  for each row execute function public.zablokuj_dostep_do_elementu();
create trigger blokuj_dostep_domyslna before insert or update on public.listy_domyslne
  for each row execute function public.zablokuj_dostep_do_elementu();

create or replace function public.utworz_zaproszenie(wybrana_lista uuid, kod_wejscie text) returns text
language plpgsql security definer set search_path = '' as $$
declare skrot_kodu text;
begin
  if not public.ma_dostep_lista(wybrana_lista) or kod_wejscie !~ '^[0-9a-f]{64}$' or kod_wejscie is null then
    raise exception 'Operacja niedostępna';
  end if;
  perform 1 from public.listy where id = wybrana_lista for update;
  if not public.ma_dostep_lista(wybrana_lista) then raise exception 'Operacja niedostępna'; end if;
  skrot_kodu := encode(extensions.digest(kod_wejscie, 'sha256'), 'hex');
  insert into public.zaproszenia_list(lista_id, autor, skrot)
    values (wybrana_lista, auth.uid(), skrot_kodu) on conflict (skrot) do nothing;
  if not exists (select 1 from public.zaproszenia_list z where z.skrot = skrot_kodu
      and z.lista_id = wybrana_lista and z.autor = auth.uid()
      and z.wykorzystane is null and z.cofniete is null) then
    raise exception 'Operacja niedostępna';
  end if;
  return kod_wejscie;
end $$;

create or replace function public.utworz_zaproszenie_do_wyslania(wybrana_lista uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare kod text; nowe_id uuid;
begin
  if not public.ma_dostep_lista(wybrana_lista) then raise exception 'Operacja niedostępna'; end if;
  perform 1 from public.listy where id = wybrana_lista for update;
  if not public.ma_dostep_lista(wybrana_lista) then raise exception 'Operacja niedostępna'; end if;
  kod := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  insert into public.zaproszenia_list(lista_id, autor, skrot)
    values (wybrana_lista, auth.uid(), encode(extensions.digest(kod, 'sha256'), 'hex')) returning id into nowe_id;
  return jsonb_build_object('id', nowe_id, 'kod', kod);
end $$;

-- Wszystkie operacje zaproszeń blokują listę przed samym zaproszeniem.
create or replace function public.przyjmij_zaproszenie(kod_zaproszenia text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare zap public.zaproszenia_list%rowtype; lista uuid; skrot_kodu text;
begin
  if auth.uid() is null or kod_zaproszenia is null or length(kod_zaproszenia) <> 64 then raise exception 'Zaproszenie jest niedostępne'; end if;
  skrot_kodu := encode(extensions.digest(kod_zaproszenia, 'sha256'), 'hex');
  select z.lista_id into lista from public.zaproszenia_list z where z.skrot = skrot_kodu and z.wykorzystane is null and z.cofniete is null;
  if lista is null then raise exception 'Zaproszenie jest niedostępne'; end if;
  perform 1 from public.listy where id = lista for update;
  select * into zap from public.zaproszenia_list z where z.lista_id = lista and z.skrot = skrot_kodu and z.wykorzystane is null and z.cofniete is null for update;
  if not found or public.ma_dostep_lista(lista) then raise exception 'Zaproszenie jest niedostępne'; end if;
  insert into public.uczestnicy_list(lista_id, uzytkownik) values (lista, auth.uid());
  update public.zaproszenia_list set wykorzystane = now() where id = zap.id;
  return lista;
end $$;

create or replace function public.cofnij_zaproszenie(zaproszenie_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare wykonano boolean; lista uuid;
begin
  select z.lista_id into lista from public.zaproszenia_list z where z.id = zaproszenie_id
    and z.wykorzystane is null and z.cofniete is null and public.ma_dostep_lista(z.lista_id)
    and (z.autor = auth.uid() or exists (select 1 from public.listy l where l.id = z.lista_id and l.wlasciciel = auth.uid()));
  if lista is null then return false; end if;
  perform 1 from public.listy where id = lista for update;
  update public.zaproszenia_list z set cofniete = now() where z.id = zaproszenie_id and z.lista_id = lista
    and z.wykorzystane is null and z.cofniete is null and public.ma_dostep_lista(z.lista_id)
    and (z.autor = auth.uid() or exists (select 1 from public.listy l where l.id = z.lista_id and l.wlasciciel = auth.uid())) returning true into wykonano;
  return coalesce(wykonano, false);
end $$;

create or replace function public.rezerwuj_wysylke_zaproszenia(wybrana_lista uuid, operacja_wejscie uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or operacja_wejscie is null or not public.ma_dostep_lista(wybrana_lista) then
    raise exception 'Operacja niedostępna';
  end if;
  perform 1 from public.listy where id = wybrana_lista for update;
  if not public.ma_dostep_lista(wybrana_lista) then raise exception 'Operacja niedostępna'; end if;
  insert into public.proby_wysylki_zaproszen(operacja, lista_id, autor)
    values (operacja_wejscie, wybrana_lista, auth.uid()) on conflict do nothing;
  return found;
end $$;

create or replace function public.wczytaj_historie(historia_id uuid, operacja_wejscie uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare wynik uuid; lista uuid; poprzednia public.proby_wczytania_historii%rowtype;
begin
  if auth.uid() is null or operacja_wejscie is null then raise exception 'Operacja niedostępna'; end if;
  select h.lista_id into lista from public.historia_list h where h.id = historia_id;
  if lista is null or not public.ma_dostep_lista(lista) then raise exception 'Operacja niedostępna'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(operacja_wejscie::text, 0));
  perform 1 from public.listy where id = lista for update;
  if not exists (select 1 from public.historia_list h where h.id = historia_id and h.lista_id = lista and public.ma_dostep_lista(h.lista_id)) then
    raise exception 'Operacja niedostępna';
  end if;
  select * into poprzednia from public.proby_wczytania_historii p where p.operacja = operacja_wejscie;
  if found then
    if poprzednia.autor <> auth.uid() or poprzednia.historia_id <> historia_id then raise exception 'Operacja niedostępna'; end if;
    return poprzednia.kopia_id;
  end if;
  wynik := public.wczytaj_historie_wewnetrzne(historia_id);
  insert into public.proby_wczytania_historii(operacja, autor, historia_id, kopia_id)
    values (operacja_wejscie, auth.uid(), historia_id, wynik);
  return wynik;
end $$;

create or replace function public.ustaw_koszyk(produkt_id uuid, oczekiwana_wersja bigint, nowy_stan boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
declare zapisano boolean; lista uuid;
begin
  if auth.uid() is null or nowy_stan is null then return false; end if;
  select k.lista_id into lista from public.produkty p join public.kategorie k on k.id = p.kategoria_id where p.id = produkt_id;
  if lista is null or not public.ma_dostep_lista(lista) then return false; end if;
  perform 1 from public.listy where id = lista for update;
  if not public.ma_dostep_lista(lista) then return false; end if;
  update public.produkty p set w_koszyku = nowy_stan, wersja = p.wersja + 1
    from public.kategorie k where p.id = produkt_id and p.kategoria_id = k.id and k.lista_id = lista
      and public.ma_dostep_lista(k.lista_id) and p.wybrany and p.wersja = oczekiwana_wersja returning true into zapisano;
  return coalesce(zapisano, false);
end $$;

create or replace function public.zapisz_produkt(produkt_id uuid, oczekiwana_wersja bigint, nowa_nazwa text, nowy_wybor boolean, nowa_jednostka text, nowa_ilosc numeric)
returns boolean language plpgsql security definer set search_path = '' as $$
declare zapisano boolean; lista uuid;
begin
  if auth.uid() is null then return false; end if;
  if nowa_nazwa is null or length(trim(nowa_nazwa)) not between 1 and 80 or nowy_wybor is null or nowa_ilosc is null or nowa_jednostka is null
    or not ((nowa_jednostka = 'szt.' and nowa_ilosc between 1 and 999 and nowa_ilosc = trunc(nowa_ilosc))
         or (nowa_jednostka = 'kg' and nowa_ilosc between 0.01 and 999.99 and nowa_ilosc * 100 = trunc(nowa_ilosc * 100))) then
    raise exception 'Nieprawidłowe dane produktu' using errcode = '22023';
  end if;
  select k.lista_id into lista from public.produkty p join public.kategorie k on k.id = p.kategoria_id where p.id = produkt_id;
  if lista is null or not public.ma_dostep_lista(lista) then return false; end if;
  perform 1 from public.listy where id = lista for update;
  if not public.ma_dostep_lista(lista) then return false; end if;
  update public.produkty p set nazwa = trim(nowa_nazwa), wybrany = nowy_wybor, jednostka = nowa_jednostka,
    ilosc = nowa_ilosc, w_koszyku = case when nowy_wybor then p.w_koszyku else false end, wersja = p.wersja + 1
    from public.kategorie k where p.id = produkt_id and p.kategoria_id = k.id and k.lista_id = lista
      and public.ma_dostep_lista(k.lista_id) and p.wersja = oczekiwana_wersja returning true into zapisano;
  return coalesce(zapisano, false);
end $$;
