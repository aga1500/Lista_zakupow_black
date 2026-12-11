# F04 · Zakupy w sklepie
**Status:** częściowo zrealizowana — do dalszej weryfikacji · **Priorytet:** MVP-1 · **Złożoność:** wysoka → Wysoki, bo zmienia stan współdzielonych danych i ma kilka stanów zakończenia. **Zależy od:** F03 · **Źródło:** prototyp, DEC-4, DEC-6, DEC-8, DEC-14, DEC-24.

## Do przeczytania
`AGENTS.md`; specyfikacja sekcje 5, 6 Produkt, 7, 11–12; plan F04.

## Cel i zachowanie
E5 pokazuje wybrane produkty, ilości i jednostki; każda osoba zaznacza produkty w osobnym koszyku. Po sprawdzeniu na górze są brakujące, podświetlone i pogrupowane kategoriami, a pod nimi produkty w koszyku, także w kategoriach. Zakupy można zakończyć z brakami po ostrzeżeniu (DEC-8); przy zakończeniu zapisywana jest ostatnia lista, a zerowany jest tylko koszyk osoby kończącej. Usunięcie produktu z wyboru czyści jego oznaczenia we wszystkich koszykach (DEC-4, DEC-14, DEC-24, DEC-32).

## Kryteria akceptacji
- F04-KA1 [test, ręcznie]: przy dwóch wybranych produktach i jednym w koszyku po sprawdzeniu brakujący jest w górnej sekcji pod nazwą kategorii, wyróżniony, a produkt w koszyku w dolnej sekcji pod swoją kategorią.
- F04-KA2 [test]: jeśli wszystko jest w koszyku, nie ma brakujących produktów, a użytkownik widzi informację o ich braku.
- F04-KA3 [test]: dla pustej listy użytkownik widzi stan pusty i nie może uruchomić sprawdzania.
- F04-KA4 [test]: konto bez uprawnień nie odczytuje ani nie zmienia stanu koszyka (N1).
- F04-KA5 [test, ręcznie]: własne odhaczenie widać po powrocie do zakupów, natomiast koszyki innych uczestników są niezależne; zakończenie czyści tylko koszyk osoby kończącej (DEC-32).

## Błędy i ochrona danych
Błąd zapisu odhaczenia musi być widoczny; zachować wybór do ponowienia, bez automatycznej próby i bez sugerowania sukcesu. Konflikt zmian produktu obsługuje DEC-22. Treść listy nie trafia do logów.

## Poza zakresem / ręcznie
Historia i zapis ostatniej listy w F06. Odhacz jeden z dwóch produktów, sprawdź obie sekcje, odhacz drugi i ponów sprawdzenie.
