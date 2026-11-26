# F07 · Kolejność kategorii i produktów
**Status:** częściowo zrealizowana — do dalszej weryfikacji · **Priorytet:** MVP-1 · **Złożoność:** średnia → Średni; dotyczy istniejących danych, uprawnień i konfliktów zmian. **Zależy od:** F03 · **Źródło:** DEC-5, DEC-27, A2.

## Do przeczytania
`AGENTS.md`; specyfikacja sekcje 4, 6 Kategoria/Produkt, 7, 9, 11–12; plan F07.

## Cel i zachowanie
Uczestnik przesuwa całe kategorie oraz produkty wewnątrz ich kategorii, palcem lub dostępną alternatywą bez gestu. Zapisana kolejność jest wspólna dla uczestników. Przenoszenie produktu do innej kategorii nie wynika z decyzji właściciela i nie jest częścią tej karty.

## Kryteria akceptacji
- F07-KA1 [test, ręcznie]: przesunięcie kategorii B przed A utrzymuje kolejność B, A po ponownym otwarciu i u drugiego uczestnika.
- F07-KA2 [test, ręcznie]: przesunięcie produktu drugiego przed pierwszy zmienia kolejność tylko w jego kategorii i utrzymuje ją po ponownym otwarciu.
- F07-KA3 [ręcznie]: obie operacje można wykonać palcem oraz bez gestu, korzystając z klawiatury.
- F07-KA4 [test]: nieuprawnione konto nie może zmienić kolejności nawet z pominięciem interfejsu (N1).
- F07-KA5 [test]: błąd zapisu jest widoczny, a użytkownik może ponowić zmianę; sukces pojawia się dopiero po zapisie.

## Błędy i ochrona danych
Nieudana zmiana nie może po cichu nadpisać zapisanej kolejności; zachować informację o zamierzonym ruchu do ponowienia, bez automatycznej próby. Konflikty jednoczesnego przestawiania określa DEC-27. Treść list nie trafia do logów.

## Poza zakresem / ręcznie
Nie implementować przenoszenia między kategoriami bez decyzji. Przestaw dwie kategorie i dwa produkty, odśwież oraz sprawdź na drugim koncie.
