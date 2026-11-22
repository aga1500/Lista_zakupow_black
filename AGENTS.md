# Zasady pracy — Moje zakupy

- Przeczytaj właściwą kartę w `docs/funkcje/`, wskazane sekcje `docs/specyfikacja.md` i odpowiednią część `docs/plan.md`. Otwartych pytań nie rozstrzygaj samodzielnie. Jedna karta na sesję; dokumentuj decyzje i weryfikację w planie.
- `index.html` to prototyp; `design.md` to inspiracja wizualna, nie specyfikacja funkcji zdrowotnych. Nie zmieniaj ich bez osobnej potrzeby i uzgodnienia.
- Tylko fikcyjne konta i dane w pracy agenta. Nie czytaj, nie wypisuj i nie zmieniaj plików `.env`, danych prywatnych ani produkcyjnych; właściciel sam konfiguruje produkcję. Sekrety pozostają poza repozytorium, a `.env.example` zawiera wyłącznie nazwy.
- Rozdziel środowiska, stosuj minimalne uprawnienia. Wszystkie odczyty i zapisy list i historii muszą być autoryzowane przez serwer lub bazę; ukryty przycisk nie jest zabezpieczeniem. Nie umieszczaj kluczy uprzywilejowanych w przeglądarce.
- Nie zapisuj danych osobowych ani zawartości list w logach, adresach URL czy komunikatach błędów. Testuj odizolowanie kont i odebranie dostępu. Przed użyciem prawdziwych danych rozstrzygnij Q4 i sprawdź warunki usług.
- Każdą funkcję zweryfikuj według jej kryteriów i niezmienników N1–N5, dokumentuj wyniki i ograniczenia. Nie pokazuj powodzenia przed zapisem. Pisz dokumentację i interfejs po polsku.
