-- Rezerwacja nie przechowuje adresu ani kodu zaproszenia.
create table public.proby_wysylki_zaproszen (
  operacja uuid primary key,
  lista_id uuid not null references public.listy(id) on delete cascade,
  autor uuid not null references auth.users(id) on delete cascade
);
alter table public.proby_wysylki_zaproszen enable row level security;
revoke all on public.proby_wysylki_zaproszen from public, anon, authenticated;

create function public.rezerwuj_wysylke_zaproszenia(wybrana_lista uuid, operacja_wejscie uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or operacja_wejscie is null or not public.ma_dostep_lista(wybrana_lista) then
    raise exception 'Operacja niedostępna';
  end if;
  insert into public.proby_wysylki_zaproszen(operacja, lista_id, autor)
    values (operacja_wejscie, wybrana_lista, auth.uid()) on conflict do nothing;
  return found;
end;
$$;
revoke all on function public.rezerwuj_wysylke_zaproszenia(uuid, uuid) from public, anon;
grant execute on function public.rezerwuj_wysylke_zaproszenia(uuid, uuid) to authenticated;
