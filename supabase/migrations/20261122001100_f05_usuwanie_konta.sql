-- Trigger obejmuje również usunięcie konta przez usługę Auth poza interfejsem aplikacji.
create function public.przekaz_lub_usun_listy_przed_usunieciem_konta() returns trigger
language plpgsql security definer set search_path = '' as $$
declare lista record; nastepca uuid;
begin
  for lista in select id from public.listy where wlasciciel = old.id order by id for update loop
    select u.uzytkownik into nastepca from public.uczestnicy_list u
      where u.lista_id = lista.id and u.uzytkownik <> old.id
      order by u.dolaczono, u.uzytkownik limit 1 for update;
    if nastepca is null then
      delete from public.listy where id = lista.id;
    else
      update public.listy set wlasciciel = nastepca where id = lista.id;
      delete from public.uczestnicy_list where lista_id = lista.id and uzytkownik = nastepca;
    end if;
    nastepca := null;
  end loop;
  return old;
end $$;
revoke all on function public.przekaz_lub_usun_listy_przed_usunieciem_konta() from public, anon, authenticated;
create trigger f05_przed_usunieciem_konta before delete on auth.users
for each row execute function public.przekaz_lub_usun_listy_przed_usunieciem_konta();

create function public.usun_wlasne_konto() returns boolean
language plpgsql security definer set search_path = '' as $$
declare wykonano boolean;
begin
  if auth.uid() is null then return false; end if;
  delete from auth.users where id = auth.uid() returning true into wykonano;
  return coalesce(wykonano, false);
end $$;
revoke all on function public.usun_wlasne_konto() from public, anon;
grant execute on function public.usun_wlasne_konto() to authenticated;
