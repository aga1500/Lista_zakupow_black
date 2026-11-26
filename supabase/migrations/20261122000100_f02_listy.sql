create table public.listy (
  id uuid primary key default gen_random_uuid(),
  wlasciciel uuid not null references auth.users(id) on delete cascade,
  unique (wlasciciel, id)
);
create table public.listy_domyslne (
  uzytkownik uuid primary key references auth.users(id) on delete cascade,
  lista_id uuid not null,
  foreign key (uzytkownik, lista_id) references public.listy(wlasciciel, id) on delete cascade
);
create table public.kategorie (
  id uuid primary key default gen_random_uuid(),
  lista_id uuid not null references public.listy(id) on delete cascade,
  nazwa text not null check (length(trim(nazwa)) between 1 and 80),
  kolejnosc integer not null default 0
);
create table public.produkty (
  id uuid primary key default gen_random_uuid(),
  kategoria_id uuid not null references public.kategorie(id) on delete cascade,
  nazwa text not null check (length(trim(nazwa)) between 1 and 80),
  kolejnosc integer not null default 0
);

alter table public.listy enable row level security;
alter table public.listy_domyslne enable row level security;
alter table public.kategorie enable row level security;
alter table public.produkty enable row level security;
revoke all on public.listy, public.listy_domyslne, public.kategorie, public.produkty from anon, authenticated;
grant select, insert, update, delete on public.listy, public.listy_domyslne, public.kategorie, public.produkty to authenticated;

create policy wlasciciel_listy on public.listy for all to authenticated
  using (wlasciciel = (select auth.uid())) with check (wlasciciel = (select auth.uid()));
create policy wlasna_domyslna on public.listy_domyslne for all to authenticated
  using (uzytkownik = (select auth.uid())) with check (uzytkownik = (select auth.uid()));
create policy wlasne_kategorie on public.kategorie for all to authenticated
  using (exists (select 1 from public.listy l where l.id = lista_id and l.wlasciciel = (select auth.uid())))
  with check (exists (select 1 from public.listy l where l.id = lista_id and l.wlasciciel = (select auth.uid())));
create policy wlasne_produkty on public.produkty for all to authenticated
  using (exists (select 1 from public.kategorie k join public.listy l on l.id = k.lista_id where k.id = kategoria_id and l.wlasciciel = (select auth.uid())))
  with check (exists (select 1 from public.kategorie k join public.listy l on l.id = k.lista_id where k.id = kategoria_id and l.wlasciciel = (select auth.uid())));

create function public.utworz_liste_domyslna(kategorie_wejscie jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  lista uuid;
  kategoria uuid;
  k jsonb;
  p jsonb;
  ki integer := 0;
  pi integer;
begin
  if auth.uid() is null or jsonb_typeof(kategorie_wejscie) is distinct from 'array' then
    raise exception 'Nie można utworzyć listy';
  end if;
  insert into public.listy(wlasciciel) values (auth.uid()) returning id into lista;
  insert into public.listy_domyslne(uzytkownik, lista_id) values (auth.uid(), lista);
  for k in select value from jsonb_array_elements(kategorie_wejscie) loop
    insert into public.kategorie(lista_id, nazwa, kolejnosc) values (lista, k->>'nazwa', ki) returning id into kategoria;
    ki := ki + 1;
    pi := 0;
    for p in select value from jsonb_array_elements(k->'produkty') loop
      insert into public.produkty(kategoria_id, nazwa, kolejnosc) values (kategoria, p #>> '{}', pi);
      pi := pi + 1;
    end loop;
  end loop;
  return lista;
end $$;
revoke all on function public.utworz_liste_domyslna(jsonb) from public, anon;
grant execute on function public.utworz_liste_domyslna(jsonb) to authenticated;
