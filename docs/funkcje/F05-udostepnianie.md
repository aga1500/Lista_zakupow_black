# F05 · Udostępnianie listy
**Status:** zrealizowana lokalnie — integracja docelowej poczty do weryfikacji · **Priorytet:** MVP-1 · **Złożoność:** wysoka → Wysoki, bo wprowadza uprawnienia i zaproszenia. **Zależy od:** F01, F02 · **Źródło:** DEC-2, DEC-10–13, DEC-17–18, DEC-25, A5.

## Do przeczytania
`AGENTS.md`; specyfikacja sekcje 4, 6 Lista/Konto, 7, 11–12; plan F05.

## Cel i zachowanie
Właściciel i uczestnicy mogą zapraszać inne osoby do wspólnej edycji; tylko właściciel odbiera dostęp. Zaproszony po przyjęciu i zalogowaniu widzi listę oraz jej historię. Kanały, ważność, cofanie i widoczność uczestników określają DEC-10–13, wybór domyślnej listy DEC-15, a odejście właściciela DEC-17–18. Odebranie dostępu cofa niewykorzystane zaproszenia odebranego uczestnika zgodnie z DEC-25.

## Kryteria akceptacji
- F05-KA1 [test, ręcznie]: zaproszony B uzyskuje dostęp po przyjęciu zaproszenia, a bez zaproszenia C go nie ma.
- F05-KA2 [test]: uczestnik B może zaprosić inne konto zgodnie z DEC-10–12.
- F05-KA3 [test]: po odebraniu dostępu przez właściciela B nie może odczytać ani zmienić listy lub historii, także bez interfejsu (N1).
- F05-KA4 [test]: próba odebrania dostępu przez uczestnika B jest odrzucana również bez interfejsu (N2).
- F05-KA5 [ręcznie]: właściciel widzi wynik zaproszenia albo odebrania dostępu dopiero po wykonaniu operacji.

## Błędy i ochrona danych
Nieudane zaproszenie lub odebranie dostępu: komunikat, zachowany formularz i ręczne ponowienie; brak automatycznych prób. Nie ujawniać istnienia kont ani danych osobowych osobom nieuprawnionym; uczestnicy widzą wzajemnie tylko nazwy wyświetlane zgodnie z DEC-13. Nie umieszczać danych osobowych w adresach URL ani logach.

## Poza zakresem / ręcznie
Bez publicznego dostępu. Na trzech fikcyjnych kontach sprawdź zaproszenie, dalsze zaproszenie i odebranie uprawnienia.
