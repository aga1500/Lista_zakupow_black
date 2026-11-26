-- INSERT ... RETURNING sprawdza odczyt nowego wiersza, zanim zapytanie pomocnicze go zobaczy.
alter policy odczyt_listy on public.listy using (wlasciciel = (select auth.uid()) or public.ma_dostep_lista(id));
alter function public.ma_dostep_lista(uuid) stable;
