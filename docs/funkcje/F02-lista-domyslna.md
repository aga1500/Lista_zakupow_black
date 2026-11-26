# F02 · Lista domyślna
**Status:** częściowo zrealizowana — do dalszej weryfikacji · **Priorytet:** MVP-1 · **Złożoność:** wysoka → Wysoki, bo tworzy prywatne dane i reguły ich dostępu. **Zależy od:** F01 · **Źródło:** DEC-3, DEC-15, prototyp.

## Do przeczytania
`AGENTS.md`; specyfikacja sekcje 4–7, 11–12; plan F02.

## Cel i zachowanie
Przy pierwszym uruchomieniu użytkownik tworzy własną listę produktów i kategorii albo wybiera listę przykładową twórcy. Lista wskazana przez użytkownika jako domyślna otwiera się po zalogowaniu (DEC-15). Przykładowe kategorie i produkty pochodzą z prototypu, jeśli właściciel nie zmieni ich później.

## Kryteria akceptacji
- F02-KA1 [ręcznie]: nowe konto widzi obie możliwości rozpoczęcia.
- F02-KA2 [test, ręcznie]: wybranie przykładu tworzy użytkownikowi edytowalną kopię; zmiany nie modyfikują wzoru.
- F02-KA3 [test, ręcznie]: po ponownym zalogowaniu otwiera się jego lista domyślna wraz z zapisanymi danymi.
- F02-KA4 [test]: konto bez uprawnień nie odczytuje ani nie zmienia utworzonej listy (N1).

## Błędy i ochrona danych
Przy błędzie tworzenia zachować wpisy i wybrany wariant, pokazać możliwość ponowienia bez automatycznej próby; nie ogłaszać sukcesu. Dane dostępne wyłącznie uprawnionym, testować na kontach fikcyjnych.

## Poza zakresem / ręcznie
Historia i zaproszenia są w F06 i F05. Utwórz obie wersje na fikcyjnych kontach, odśwież i zaloguj się ponownie.
