# F06 · Ostatnia lista i historia
**Status:** zablokowana Q1, Q3, Q5 · **Priorytet:** MVP-1 · **Złożoność:** wysoka → Wysoki, bo dotyczy kopii, limitu, współdzielenia i zastępowania danych. **Zależy od:** F04, F05 · **Źródło:** DEC-3–5, A3–A4.

## Do przeczytania
`AGENTS.md`; specyfikacja sekcje 4–7, 11–12; plan F06.

## Cel i zachowanie
Po zakończeniu zakupów aplikacja zapisuje ostatnią listę, niezależnie od pięciu miejsc na kopie zapisywane na życzenie. Uczestnicy widzą wspólną historię z nazwami według dat zakupów. Po zapełnieniu pięciu miejsc zapis nowej listy wymaga potwierdzenia usunięcia najstarszej. Wczytanie wymaga ostrzeżenia, zastępuje aktualną listę i przywraca wybrane produkty oraz ilości; w koszyku nie ma żadnego produktu. Historyczna kopia pozostaje niezmieniona.

## Kryteria akceptacji
- F06-KA1 [test]: zakończenie zakupów tworzy lub zastępuje ostatnią listę, nie usuwając żadnej z pięciu zapisanych na życzenie.
- F06-KA2 [test, ręcznie]: przy pięciu zapisanych kopiach próba zapisu szóstej pokazuje ostrzeżenie „Twój limit zapisanych list się skończył. Zapisanie aktualnej listy spowoduje usunięcie najstarszej listy”; anulowanie nic nie zmienia, potwierdzenie zastępuje najstarszą.
- F06-KA3 [test, ręcznie]: przed wczytaniem pojawia się ostrzeżenie o zastąpieniu aktualnej listy; anulowanie nic nie zmienia, potwierdzenie wczytuje wybrane produkty i ilości ze wszystkimi produktami poza koszykiem.
- F06-KA4 [test]: edycja wczytanej listy nie zmienia kopii w historii (N3); uczestnik ma dostęp do tej samej historii, a nieuprawnione konto nie ma dostępu (N1).
- F06-KA5 [test]: błąd zapisu lub wczytania nie pokazuje sukcesu ani nie usuwa istniejącej kopii; użytkownik dostaje komunikat i możliwość ponowienia.

## Błędy i ochrona danych
Nieudane operacje zachowują aktualną listę i historię, bez automatycznego ponowienia. Moment zakończenia: Q1; wpływ wczytania na innych: Q3; daty i jednoczesne zapisy: Q5. Nazwy i zawartość list nie trafiają do logów.

## Poza zakresem / ręcznie
Bez nieograniczonego archiwum. Zapisz pięć kopii, anuluj i potwierdź szósty zapis; wczytaj kopię, edytuj i sprawdź, że kopia pozostała bez zmian.
