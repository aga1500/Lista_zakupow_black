-- Kod zwracany jest wyłącznie wywołującemu; w bazie pozostaje sam skrót.
create function public.utworz_zaproszenie_do_wyslania(wybrana_lista uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare kod text; nowe_id uuid;
begin
  if not public.ma_dostep_lista(wybrana_lista) then raise exception 'Operacja niedostępna'; end if;
  kod := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  insert into public.zaproszenia_list(lista_id, autor, skrot)
    values (wybrana_lista, auth.uid(), encode(extensions.digest(kod, 'sha256'), 'hex')) returning id into nowe_id;
  return jsonb_build_object('id', nowe_id, 'kod', kod);
end $$;
revoke all on function public.utworz_zaproszenie_do_wyslania(uuid) from public, anon;
grant execute on function public.utworz_zaproszenie_do_wyslania(uuid) to authenticated;
