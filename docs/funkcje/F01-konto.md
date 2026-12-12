# F01 · Konto i logowanie
**Status:** częściowo zrealizowana — do weryfikacji i dokończenia · **Priorytet:** MVP-1 · **Złożoność:** wysoka → Wysoki, bo wprowadza dane kont i usługę logowania. **Zależy od:** F00 · **Źródło:** DEC-1, DEC-9, DEC-17–18, A5.

## Do przeczytania
`AGENTS.md`; specyfikacja sekcje 4, 6 Konto, 7, 8, 12; plan F01.

## Cel i zachowanie
Każda osoba ma własne konto i loguje się przed dostępem do list. Logowanie odbywa się przez e-mail i hasło albo Google (DEC-9), za pośrednictwem Supabase Auth zgodnie z planem. Usunięcie konta i postępowanie z listami właściciela określają DEC-17 i DEC-18; procedurę oraz warunki usługi trzeba sprawdzić przed użyciem prawdziwych danych.

Zgodnie z DEC-38 osoba może poprosić o link do ustawienia nowego hasła; komunikat nie ujawnia istnienia konta, a nowe hasło jest zapisywane przez usługę uwierzytelniania po potwierdzeniu linku.

## Kryteria akceptacji
- F01-KA1 [test, ręcznie]: po zalogowaniu konto A uzyskuje własną sesję; bez ważnej sesji lista jest niedostępna.
- F01-KA2 [test]: konto C bez zaproszenia nie odczytuje ani nie zmienia listy A/B także bez interfejsu (N1).
- F01-KA3 [test]: błędne dane lub niedostępność usługi nie tworzą sesji i nie ujawniają sekretów.
- F01-KA4 [ręcznie]: po wylogowaniu dostęp wymaga ponownego uwierzytelnienia.

## Błędy i ochrona danych
Przy błędzie logowania wyświetlić czytelny komunikat i możliwość ponowienia; dane formularza inne niż hasło zachować, nie ponawiać automatycznie. Usuwanie konta wymaga obsługi własności i członkostwa zgodnie z DEC-17–18. Tylko testowe konta, brak danych logowania w logach.

## Poza zakresem / ręcznie
Bez własnego mechanizmu haseł. Sprawdź logowanie, wylogowanie i próbę dostępu kontem C.
