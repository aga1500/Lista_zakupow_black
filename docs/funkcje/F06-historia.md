# F06 · Ostatnia lista i historia
**Status:** częściowo zrealizowana — do dalszej weryfikacji · **Priorytet:** MVP-1 · **Złożoność:** wysoka → Wysoki, bo dotyczy kopii, limitu i współdzielenia danych. **Zależy od:** F04, F05 · **Źródło:** DEC-3–5, DEC-8, DEC-14, DEC-16, DEC-21, DEC-26, A3–A4.

## Do przeczytania
`AGENTS.md`; specyfikacja sekcje 4–7, 11–12; plan F06.

## Cel i zachowanie
Po zakończeniu zakupów aplikacja zapisuje ostatnią listę, niezależnie od pięciu miejsc na kopie zapisywane na życzenie. Uczestnicy widzą wspólną historię z nazwami według daty i numeru zgodnie z DEC-21 i DEC-26. Po zapełnieniu pięciu miejsc zapis nowej listy wymaga potwierdzenia usunięcia najstarszej. Wczytanie wymaga ostrzeżenia i tworzy prywatną kopię dla osoby wczytującej, bez zmiany bieżącej listy pozostałych uczestników; zachowuje wybór produktów i ilości, a żaden produkt nie jest w koszyku. Historyczna kopia pozostaje niezmieniona.

## Kryteria akceptacji
- F06-KA1 [test]: zakończenie zakupów tworzy lub zastępuje ostatnią listę, nie usuwając żadnej z pięciu zapisanych na życzenie.
- F06-KA2 [test, ręcznie]: przy pięciu zapisanych kopiach próba zapisu szóstej pokazuje ostrzeżenie „Twój limit zapisanych list się skończył. Zapisanie aktualnej listy spowoduje usunięcie najstarszej listy”; anulowanie nic nie zmienia, potwierdzenie zastępuje najstarszą.
- F06-KA3 [test, ręcznie]: przed wczytaniem pojawia się ostrzeżenie; anulowanie nic nie zmienia, a potwierdzenie tworzy prywatną kopię z zachowanym wyborem produktów i ilościami, ze wszystkimi produktami poza koszykiem. Bieżąca lista pozostałych uczestników pozostaje bez zmian (DEC-16).
- F06-KA4 [test]: edycja wczytanej listy nie zmienia kopii w historii (N3); uczestnik ma dostęp do tej samej historii, a nieuprawnione konto nie ma dostępu (N1).
- F06-KA5 [test]: błąd zapisu lub wczytania nie pokazuje sukcesu ani nie usuwa istniejącej kopii; użytkownik dostaje komunikat i możliwość ponowienia.

## Błędy i ochrona danych
Nieudane operacje zachowują aktualną listę i historię, bez automatycznego ponowienia. Zakończenie zakupów, wpływ wczytania i nazwy historii określają DEC-4, DEC-8, DEC-14, DEC-16 i DEC-21. Nazwy i zawartość list nie trafiają do logów.

## Poza zakresem / ręcznie
Bez nieograniczonego archiwum. Zapisz pięć kopii, anuluj i potwierdź szósty zapis; wczytaj kopię, edytuj i sprawdź, że kopia pozostała bez zmian.
