-- Oznaczenia koszyka są prywatne dla uczestnika, a produkty pozostają wspólne.
create table public.osobiste_koszyki (
  produkt_id uuid not null references public.produkty(id) on delete cascade,
  uzytkownik uuid not null references auth.users(id) on delete cascade,
  primary key (produkt_id, uzytkownik)
);
alter table public.osobiste_koszyki enable row level security;
revoke all on public.osobiste_koszyki from public, anon, authenticated;
grant select on public.osobiste_koszyki to authenticated;
create policy odczyt_wlasnego_koszyka on public.osobiste_koszyki for select to authenticated
  using (uzytkownik = (select auth.uid()) and exists (
    select 1 from public.produkty p join public.kategorie k on k.id = p.kategoria_id
    where p.id = produkt_id and public.ma_dostep_lista(k.lista_id)
  ));

-- Historyczne wspólne oznaczenia zachowuje właścicielka listy.
insert into public.osobiste_koszyki(produkt_id, uzytkownik)
  select p.id, l.wlasciciel from public.produkty p
  join public.kategorie k on k.id = p.kategoria_id join public.listy l on l.id = k.lista_id
  where p.wybrany and p.w_koszyku;
update public.produkty set w_koszyku = false where w_koszyku;
alter table public.produkty add constraint stary_koszyk_nieuzywany check (not w_koszyku);

create function public.wyczysc_koszyki_niewybranego() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.wybrany and not new.wybrany then
    delete from public.osobiste_koszyki where produkt_id = new.id;
  end if;
  return new;
end $$;
revoke all on function public.wyczysc_koszyki_niewybranego() from public, anon, authenticated;
create trigger f04_wyczysc_koszyki_niewybranego after update of wybrany on public.produkty
  for each row execute function public.wyczysc_koszyki_niewybranego();

create or replace function public.ustaw_koszyk(produkt_id uuid, oczekiwana_wersja bigint, nowy_stan boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
declare lista uuid; zapisano boolean;
begin
  if auth.uid() is null or nowy_stan is null then return false; end if;
  select k.lista_id into lista from public.produkty p join public.kategorie k on k.id = p.kategoria_id where p.id = produkt_id;
  if lista is null or not public.ma_dostep_lista(lista) then return false; end if;
  perform 1 from public.listy where id = lista for update;
  if not public.ma_dostep_lista(lista) then return false; end if;
  update public.produkty p set wersja = p.wersja + 1
    from public.kategorie k where p.id = produkt_id and p.kategoria_id = k.id and k.lista_id = lista
      and p.wybrany and p.wersja = oczekiwana_wersja returning true into zapisano;
  if not coalesce(zapisano, false) then return false; end if;
  if nowy_stan then
    insert into public.osobiste_koszyki(produkt_id, uzytkownik) values (produkt_id, auth.uid()) on conflict do nothing;
  else
    delete from public.osobiste_koszyki o where o.produkt_id = ustaw_koszyk.produkt_id and o.uzytkownik = auth.uid();
  end if;
  return true;
end $$;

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
    delete from public.osobiste_koszyki o using public.produkty p, public.kategorie k
      where o.produkt_id = p.id and p.kategoria_id = k.id and k.lista_id = wybrana_lista and o.uzytkownik = uczestnik;
  end if;
  return coalesce(wykonano, false);
end $$;

create or replace function public.zakoncz_zakupy_wewnetrznie(wybrana_lista uuid, potwierdz_braki boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare braki boolean; nowa uuid;
begin
  perform public.zablokuj_liste_do_migawki(wybrana_lista);
  select exists (select 1 from public.produkty p join public.kategorie k on k.id = p.kategoria_id
    where k.lista_id = wybrana_lista and p.wybrany and not exists (
      select 1 from public.osobiste_koszyki o where o.produkt_id = p.id and o.uzytkownik = auth.uid()
    )) into braki;
  if braki and not coalesce(potwierdz_braki, false) then return jsonb_build_object('status', 'braki'); end if;
  nowa := public.utworz_migawke_wewnetrzna(wybrana_lista, 'ostatnia');
  update public.produkty p set wersja = p.wersja + 1 from public.kategorie k
    where k.id = p.kategoria_id and k.lista_id = wybrana_lista and exists (
      select 1 from public.osobiste_koszyki o where o.produkt_id = p.id and o.uzytkownik = auth.uid()
    );
  delete from public.osobiste_koszyki o using public.produkty p, public.kategorie k
    where o.produkt_id = p.id and p.kategoria_id = k.id and k.lista_id = wybrana_lista and o.uzytkownik = auth.uid();
  return jsonb_build_object('status', 'zakonczono', 'id', nowa);
end $$;
