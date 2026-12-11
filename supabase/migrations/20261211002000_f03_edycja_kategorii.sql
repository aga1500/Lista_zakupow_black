create function public.zmien_nazwe_kategorii(kategoria_wejscie uuid, poprzednia_nazwa text, nowa_nazwa text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare lista uuid; zmieniono integer;
begin
  if nowa_nazwa is null or char_length(btrim(nowa_nazwa)) not between 1 and 80 then
    raise exception 'Nieprawidłowa nazwa';
  end if;
  select lista_id into lista from public.kategorie where id = kategoria_wejscie;
  if lista is null or not public.ma_dostep_lista(lista) then raise exception 'Operacja niedostępna'; end if;
  perform 1 from public.listy where id = lista for update;
  if not public.ma_dostep_lista(lista) then raise exception 'Operacja niedostępna'; end if;
  update public.kategorie set nazwa = btrim(nowa_nazwa)
    where id = kategoria_wejscie and lista_id = lista and nazwa = poprzednia_nazwa;
  get diagnostics zmieniono = row_count;
  return zmieniono = 1;
end $$;
revoke all on function public.zmien_nazwe_kategorii(uuid,text,text) from public, anon;
grant execute on function public.zmien_nazwe_kategorii(uuid,text,text) to authenticated;
