create table public.proby_zakonczenia_zakupow (
  operacja uuid primary key,
  autor uuid not null references auth.users(id) on delete cascade,
  lista_id uuid not null references public.listy(id) on delete cascade,
  historia_id uuid not null
);
alter table public.proby_zakonczenia_zakupow enable row level security;
revoke all on public.proby_zakonczenia_zakupow from public, anon, authenticated;

alter function public.zakoncz_zakupy(uuid, boolean) rename to zakoncz_zakupy_wewnetrznie;
revoke all on function public.zakoncz_zakupy_wewnetrznie(uuid, boolean) from public, anon, authenticated;

create function public.zakoncz_zakupy(wybrana_lista uuid, operacja_wejscie uuid, potwierdz_braki boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare wynik jsonb; poprzednia public.proby_zakonczenia_zakupow%rowtype;
begin
  if auth.uid() is null or operacja_wejscie is null then raise exception 'Operacja niedostępna'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(operacja_wejscie::text, 0));
  perform public.zablokuj_liste_do_migawki(wybrana_lista);
  select * into poprzednia from public.proby_zakonczenia_zakupow p where p.operacja = operacja_wejscie;
  if found then
    if poprzednia.autor <> auth.uid() or poprzednia.lista_id <> wybrana_lista then raise exception 'Operacja niedostępna'; end if;
    if not exists (select 1 from public.historia_list h where h.id = poprzednia.historia_id and h.lista_id = wybrana_lista and h.rodzaj = 'ostatnia') then
      return jsonb_build_object('status', 'zastapiono');
    end if;
    return jsonb_build_object('status', 'zakonczono', 'id', poprzednia.historia_id);
  end if;
  wynik := public.zakoncz_zakupy_wewnetrznie(wybrana_lista, potwierdz_braki);
  if wynik->>'status' = 'zakonczono' then
    insert into public.proby_zakonczenia_zakupow(operacja, autor, lista_id, historia_id)
      values (operacja_wejscie, auth.uid(), wybrana_lista, (wynik->>'id')::uuid);
  end if;
  return wynik;
end $$;
revoke all on function public.zakoncz_zakupy(uuid, uuid, boolean) from public, anon;
grant execute on function public.zakoncz_zakupy(uuid, uuid, boolean) to authenticated;
