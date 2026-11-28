create table public.proby_wczytania_historii (
  operacja uuid primary key,
  autor uuid not null references auth.users(id) on delete cascade,
  historia_id uuid not null references public.historia_list(id) on delete cascade,
  kopia_id uuid not null references public.listy(id) on delete cascade
);
alter table public.proby_wczytania_historii enable row level security;
revoke all on public.proby_wczytania_historii from public, anon, authenticated;

alter function public.wczytaj_historie(uuid) rename to wczytaj_historie_wewnetrzne;
revoke all on function public.wczytaj_historie_wewnetrzne(uuid) from public, anon, authenticated;

create function public.wczytaj_historie(historia_id uuid, operacja_wejscie uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare wynik uuid; poprzednia public.proby_wczytania_historii%rowtype;
begin
  if auth.uid() is null or operacja_wejscie is null or not exists (
    select 1 from public.historia_list h where h.id = historia_id and public.ma_dostep_lista(h.lista_id)
  ) then raise exception 'Operacja niedostępna'; end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(operacja_wejscie::text, 0));
  if not exists (select 1 from public.historia_list h where h.id = historia_id and public.ma_dostep_lista(h.lista_id)) then
    raise exception 'Operacja niedostępna';
  end if;
  select * into poprzednia from public.proby_wczytania_historii p where p.operacja = operacja_wejscie;
  if found then
    if poprzednia.autor <> auth.uid() or poprzednia.historia_id <> historia_id then
      raise exception 'Operacja niedostępna';
    end if;
    return poprzednia.kopia_id;
  end if;

  wynik := public.wczytaj_historie_wewnetrzne(historia_id);
  insert into public.proby_wczytania_historii(operacja, autor, historia_id, kopia_id)
    values (operacja_wejscie, auth.uid(), historia_id, wynik);
  return wynik;
end $$;
revoke all on function public.wczytaj_historie(uuid,uuid) from public, anon;
grant execute on function public.wczytaj_historie(uuid,uuid) to authenticated;
