create table public.proby_zapisu_historii (
  operacja uuid primary key,
  autor uuid not null references auth.users(id) on delete cascade,
  lista_id uuid not null references public.listy(id) on delete cascade,
  kopia_id uuid not null
);
alter table public.proby_zapisu_historii enable row level security;
revoke all on public.proby_zapisu_historii from public, anon, authenticated;

alter function public.zapisz_kopie_historii(uuid, uuid) rename to zapisz_kopie_historii_wewnetrznie;
revoke all on function public.zapisz_kopie_historii_wewnetrznie(uuid, uuid) from public, anon, authenticated;

create function public.zapisz_kopie_historii(wybrana_lista uuid, operacja_wejscie uuid, potwierdz_najstarsza uuid default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare wynik jsonb; poprzednia public.proby_zapisu_historii%rowtype;
begin
  if auth.uid() is null or operacja_wejscie is null then raise exception 'Operacja niedostępna'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(operacja_wejscie::text, 0));
  perform public.zablokuj_liste_do_migawki(wybrana_lista);
  select * into poprzednia from public.proby_zapisu_historii p where p.operacja = operacja_wejscie;
  if found then
    if poprzednia.autor <> auth.uid() or poprzednia.lista_id <> wybrana_lista then raise exception 'Operacja niedostępna'; end if;
    if not exists (select 1 from public.historia_list h where h.id = poprzednia.kopia_id and h.lista_id = wybrana_lista) then
      return jsonb_build_object('status', 'usunieto');
    end if;
    return jsonb_build_object('status', 'zapisano', 'id', poprzednia.kopia_id);
  end if;
  wynik := public.zapisz_kopie_historii_wewnetrznie(wybrana_lista, potwierdz_najstarsza);
  if wynik->>'status' = 'zapisano' then
    insert into public.proby_zapisu_historii(operacja, autor, lista_id, kopia_id)
      values (operacja_wejscie, auth.uid(), wybrana_lista, (wynik->>'id')::uuid);
  end if;
  return wynik;
end $$;
revoke all on function public.zapisz_kopie_historii(uuid, uuid, uuid) from public, anon;
grant execute on function public.zapisz_kopie_historii(uuid, uuid, uuid) to authenticated;
