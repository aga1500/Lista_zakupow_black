alter table public.zaproszenia_list add column przyjete_przez uuid references auth.users(id) on delete set null;

create or replace function public.przyjmij_zaproszenie(kod_zaproszenia text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare zap public.zaproszenia_list%rowtype; lista uuid; skrot_kodu text;
begin
  if auth.uid() is null or kod_zaproszenia is null or length(kod_zaproszenia) <> 64 then raise exception 'Zaproszenie jest niedostępne'; end if;
  skrot_kodu := encode(extensions.digest(kod_zaproszenia, 'sha256'), 'hex');
  select z.lista_id into lista from public.zaproszenia_list z where z.skrot = skrot_kodu and z.wykorzystane is null and z.cofniete is null;
  if lista is null then raise exception 'Zaproszenie jest niedostępne'; end if;
  perform 1 from public.listy where id = lista for update;
  select * into zap from public.zaproszenia_list z where z.lista_id = lista and z.skrot = skrot_kodu and z.wykorzystane is null and z.cofniete is null for update;
  if not found or public.ma_dostep_lista(lista) then raise exception 'Zaproszenie jest niedostępne'; end if;
  insert into public.uczestnicy_list(lista_id, uzytkownik) values (lista, auth.uid());
  update public.zaproszenia_list set wykorzystane = now(), przyjete_przez = auth.uid() where id = zap.id;
  return lista;
end $$;

create function public.czy_przyjeto_zaproszenie(kod_zaproszenia text) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and length(kod_zaproszenia) = 64 and exists (
    select 1 from public.zaproszenia_list z
    where z.skrot = encode(extensions.digest(kod_zaproszenia, 'sha256'), 'hex')
      and z.przyjete_przez = auth.uid() and z.wykorzystane is not null
      and public.ma_dostep_lista(z.lista_id)
  );
$$;
revoke all on function public.czy_przyjeto_zaproszenie(text) from public, anon;
grant execute on function public.czy_przyjeto_zaproszenie(text) to authenticated;
