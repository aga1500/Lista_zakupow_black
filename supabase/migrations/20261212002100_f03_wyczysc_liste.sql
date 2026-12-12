create function public.wyczysc_wybor_listy(wybrana_lista uuid, oczekiwane jsonb)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.ma_dostep_lista(wybrana_lista) then
    raise exception 'Operacja niedostępna';
  end if;
  if oczekiwane is null or jsonb_typeof(oczekiwane) <> 'array' then
    raise exception 'Nieprawidłowe dane';
  end if;
  perform 1 from public.listy where id = wybrana_lista for update;
  if not public.ma_dostep_lista(wybrana_lista) then raise exception 'Operacja niedostępna'; end if;
  if exists (select 1 from jsonb_to_recordset(oczekiwane) as e(id uuid, wersja bigint) where e.id is null or e.wersja is null)
     or (select count(*) from jsonb_to_recordset(oczekiwane) as e(id uuid, wersja bigint)) <>
        (select count(distinct e.id) from jsonb_to_recordset(oczekiwane) as e(id uuid, wersja bigint))
     or exists (
       (select p.id, p.wersja from public.produkty p join public.kategorie k on k.id = p.kategoria_id where k.lista_id = wybrana_lista and p.wybrany
        except select e.id, e.wersja from jsonb_to_recordset(oczekiwane) as e(id uuid, wersja bigint))
       union all
       (select e.id, e.wersja from jsonb_to_recordset(oczekiwane) as e(id uuid, wersja bigint)
        except select p.id, p.wersja from public.produkty p join public.kategorie k on k.id = p.kategoria_id where k.lista_id = wybrana_lista and p.wybrany)
     ) then return false; end if;
  update public.produkty p set wybrany = false, wersja = p.wersja + 1
    from public.kategorie k where p.kategoria_id = k.id and k.lista_id = wybrana_lista and p.wybrany;
  return true;
end $$;
revoke all on function public.wyczysc_wybor_listy(uuid,jsonb) from public, anon;
grant execute on function public.wyczysc_wybor_listy(uuid,jsonb) to authenticated;
