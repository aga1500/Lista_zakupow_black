-- Kod jest generowany w przeglądarce; baza przechowuje wyłącznie jego skrót.
drop function public.utworz_zaproszenie(uuid);

create function public.utworz_zaproszenie(wybrana_lista uuid, kod_wejscie text) returns text
language plpgsql security definer set search_path = '' as $$
declare skrot_kodu text;
begin
  if not public.ma_dostep_lista(wybrana_lista) or kod_wejscie !~ '^[0-9a-f]{64}$' or kod_wejscie is null then
    raise exception 'Operacja niedostępna';
  end if;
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
revoke all on function public.utworz_zaproszenie(uuid,text) from public, anon;
grant execute on function public.utworz_zaproszenie(uuid,text) to authenticated;
