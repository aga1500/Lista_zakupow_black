# F03 · Kategorie, produkty i ilości
**Status:** częściowo zrealizowana — do dalszej weryfikacji · **Priorytet:** MVP-1 · **Złożoność:** wysoka → Wysoki, ponieważ zapisuje współdzielone dane i wymaga kontroli konfliktów. **Zależy od:** F02 · **Źródło:** prototyp, DEC-3, DEC-19–20, DEC-22–23, A1.

## Do przeczytania
`AGENTS.md`; specyfikacja sekcje 4, 6 Lista/Kategoria/Produkt, 7, 11–12; plan F03.

## Cel i zachowanie
Uczestnik tworzy własne kategorie i produkty, wybiera produkty, ustala ilość oraz jednostkę szt. albo kg. Zmiany zapisują się we wspólnej liście. Granice ilości określają DEC-19–20, konflikty DEC-22, a zmianę jednostki DEC-23.

Zgodnie z DEC-33 uczestnik może zmienić nazwę kategorii oraz po potwierdzeniu usunąć produkt albo kategorię wraz z jej produktami ze wspólnej listy.

Zgodnie z DEC-36 uczestnik może po potwierdzeniu odznaczyć wszystkie produkty na wspólnej liście; usuwa to ich oznaczenia we wszystkich osobistych koszykach, ale nie usuwa produktów, kategorii ani historii.

## Kryteria akceptacji
- F03-KA1 [test, ręcznie]: dodana kategoria i produkt pojawiają się na liście po ponownym otwarciu przez uprawnione konto.
- F03-KA2 [test]: 2 szt. i 0,5 kg można zapisać; 0 szt. i 1,5 szt. nie są prawidłową dodatnią ilością wybranego produktu.
- F03-KA3 [test]: pusta nazwa produktu nie powoduje zapisu; użytkownik widzi powód.
- F03-KA4 [test]: nieuprawnione konto nie tworzy ani nie zmienia kategorii lub produktu nawet bez interfejsu (N1).
- F03-KA5 [ręcznie]: uprawniony uczestnik widzi zapisane zmiany po ponownym odczycie listy.

## Błędy i ochrona danych
Przy nieudanym zapisie zachować wpisy, pokazać błąd i przycisk ponowienia, bez automatycznych prób i fałszywego sukcesu. Nie zapisywać nazw produktów w logach. Przypadki jednoczesnej edycji obsługiwać zgodnie z DEC-22.

## Poza zakresem / ręcznie
Kolejność w F07, koszyk w F04. Dodaj produkt w kategorii, ustaw 2 szt., następnie inny 0,5 kg i sprawdź po ponownym otwarciu.
