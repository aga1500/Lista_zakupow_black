create table public.historia_list (
  id uuid primary key default gen_random_uuid(),
  lista_id uuid not null references public.listy(id) on delete cascade,
  rodzaj text not null check (rodzaj in ('ostatnia', 'zapisana')),
  utworzono timestamptz not null default clock_timestamp(),
  dzien date not null,
  numer integer not null check (numer > 0),
  dane jsonb not null,
  unique (lista_id, dzien, numer)
);
create unique index historia_jedna_ostatnia on public.historia_list(lista_id) where rodzaj = 'ostatnia';
create table public.historia_liczniki (
  lista_id uuid not null references public.listy(id) on delete cascade,
  dzien date not null,
  numer integer not null check (numer > 0),
  primary key (lista_id, dzien)
);
alter table public.historia_list enable row level security;
alter table public.historia_liczniki enable row level security;
revoke all on public.historia_list, public.historia_liczniki from public, anon, authenticated;
grant select on public.historia_list to authenticated;
create policy odczyt_historia on public.historia_list for select to authenticated using (public.ma_dostep_lista(lista_id));

-- Wspólna blokada serializuje kopie i zakończenia, a blokady dzieci chronią stan migawki.
create function public.zablokuj_liste_do_migawki(wybrana_lista uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.ma_dostep_lista(wybrana_lista) then raise exception 'Operacja niedostępna'; end if;
  perform 1 from public.listy where id = wybrana_lista for update;
  if not public.ma_dostep_lista(wybrana_lista) then raise exception 'Operacja niedostępna'; end if;
  perform 1 from public.kategorie where lista_id = wybrana_lista order by id for update;
  perform 1 from public.produkty p join public.kategorie k on k.id = p.kategoria_id where k.lista_id = wybrana_lista order by p.id for update of p;
end $$;

create function public.utworz_migawke_wewnetrzna(wybrana_lista uuid, typ text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare dzis date := (clock_timestamp() at time zone 'Europe/Warsaw')::date; nr integer; nowa uuid; zawartosc jsonb;
begin
  if typ not in ('ostatnia', 'zapisana') then raise exception 'Operacja niedostępna'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('nazwa', k.nazwa, 'kolejnosc', k.kolejnosc,
    'produkty', coalesce((select jsonb_agg(jsonb_build_object('nazwa', p.nazwa, 'kolejnosc', p.kolejnosc,
      'wybrany', p.wybrany, 'jednostka', p.jednostka, 'ilosc', p.ilosc) order by p.kolejnosc, p.id)
      from public.produkty p where p.kategoria_id = k.id), '[]'::jsonb)) order by k.kolejnosc, k.id), '[]'::jsonb)
  into zawartosc from public.kategorie k where k.lista_id = wybrana_lista;
  insert into public.historia_liczniki(lista_id, dzien, numer) values (wybrana_lista, dzis, 1)
  on conflict (lista_id, dzien) do update set numer = public.historia_liczniki.numer + 1 returning numer into nr;
  if typ = 'ostatnia' then delete from public.historia_list where lista_id = wybrana_lista and rodzaj = 'ostatnia'; end if;
  insert into public.historia_list(lista_id, rodzaj, dzien, numer, dane) values (wybrana_lista, typ, dzis, nr, zawartosc) returning id into nowa;
  return nowa;
end $$;
revoke all on function public.zablokuj_liste_do_migawki(uuid), public.utworz_migawke_wewnetrzna(uuid,text) from public, anon, authenticated;

create function public.zapisz_kopie_historii(wybrana_lista uuid, potwierdz_najstarsza uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare najstarsza uuid; liczba integer; nowa uuid;
begin
  perform public.zablokuj_liste_do_migawki(wybrana_lista);
  select count(*) into liczba from public.historia_list where lista_id = wybrana_lista and rodzaj = 'zapisana';
  if liczba >= 5 then
    select id into najstarsza from public.historia_list where lista_id = wybrana_lista and rodzaj = 'zapisana' order by utworzono, id limit 1;
    if potwierdz_najstarsza is distinct from najstarsza then return jsonb_build_object('status', 'limit', 'najstarsza', najstarsza); end if;
    delete from public.historia_list where id = najstarsza;
  end if;
  nowa := public.utworz_migawke_wewnetrzna(wybrana_lista, 'zapisana');
  return jsonb_build_object('status', 'zapisano', 'id', nowa);
end $$;

create function public.zakoncz_zakupy(wybrana_lista uuid, potwierdz_braki boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare braki boolean; nowa uuid;
begin
  perform public.zablokuj_liste_do_migawki(wybrana_lista);
  select exists (select 1 from public.produkty p join public.kategorie k on k.id = p.kategoria_id where k.lista_id = wybrana_lista and p.wybrany and not p.w_koszyku) into braki;
  if braki and not coalesce(potwierdz_braki, false) then return jsonb_build_object('status', 'braki'); end if;
  nowa := public.utworz_migawke_wewnetrzna(wybrana_lista, 'ostatnia');
  update public.produkty p set w_koszyku = false, wersja = p.wersja + 1
    from public.kategorie k where k.id = p.kategoria_id and k.lista_id = wybrana_lista and p.w_koszyku;
  return jsonb_build_object('status', 'zakonczono', 'id', nowa);
end $$;

create function public.wczytaj_historie(historia_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare h public.historia_list%rowtype; nowa uuid; nowa_kategoria uuid; k jsonb; p jsonb;
begin
  select * into h from public.historia_list where id = historia_id for share;
  if not found or not public.ma_dostep_lista(h.lista_id) then raise exception 'Operacja niedostępna'; end if;
  insert into public.listy(wlasciciel) values (auth.uid()) returning id into nowa;
  for k in select value from jsonb_array_elements(h.dane) loop
    insert into public.kategorie(lista_id, nazwa, kolejnosc) values (nowa, k->>'nazwa', (k->>'kolejnosc')::integer) returning id into nowa_kategoria;
    for p in select value from jsonb_array_elements(k->'produkty') loop
      insert into public.produkty(kategoria_id, nazwa, kolejnosc, wybrany, jednostka, ilosc, w_koszyku)
      values (nowa_kategoria, p->>'nazwa', (p->>'kolejnosc')::integer, (p->>'wybrany')::boolean, p->>'jednostka', (p->>'ilosc')::numeric, false);
    end loop;
  end loop;
  return nowa;
end $$;
revoke all on function public.zapisz_kopie_historii(uuid,uuid), public.zakoncz_zakupy(uuid,boolean), public.wczytaj_historie(uuid) from public, anon;
grant execute on function public.zapisz_kopie_historii(uuid,uuid), public.zakoncz_zakupy(uuid,boolean), public.wczytaj_historie(uuid) to authenticated;
