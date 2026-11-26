-- Nowe elementy trafiają na koniec także przy równoległym dodawaniu.
create function public.nowa_kategoria_na_koniec() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.listy where id = new.lista_id for update;
  select coalesce(max(kolejnosc), -1) + 1 into new.kolejnosc from public.kategorie where lista_id = new.lista_id;
  return new;
end $$;
create trigger kategorie_na_koniec before insert on public.kategorie for each row execute function public.nowa_kategoria_na_koniec();

create function public.nowy_produkt_na_koniec() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.kategorie where id = new.kategoria_id for update;
  select coalesce(max(kolejnosc), -1) + 1 into new.kolejnosc from public.produkty where kategoria_id = new.kategoria_id;
  return new;
end $$;
create trigger produkty_na_koniec before insert on public.produkty for each row execute function public.nowy_produkt_na_koniec();
revoke all on function public.nowa_kategoria_na_koniec(), public.nowy_produkt_na_koniec() from public, anon, authenticated;
