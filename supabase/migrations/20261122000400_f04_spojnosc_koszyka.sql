alter table public.produkty add constraint koszyk_tylko_dla_wybranych
  check (wybrany or not w_koszyku);
