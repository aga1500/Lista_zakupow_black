# F05 · Udostępnianie listy
**Status:** zablokowana Q2–Q4 · **Priorytet:** MVP-1 · **Złożoność:** wysoka → Wysoki, bo wprowadza uprawnienia i zaproszenia. **Zależy od:** F01, F02 · **Źródło:** DEC-2, A5.

## Do przeczytania
`AGENTS.md`; specyfikacja sekcje 4, 6 Lista/Konto, 7, 11–12; plan F05.

## Cel i zachowanie
Właściciel i uczestnicy mogą zapraszać inne osoby do wspólnej edycji; tylko właściciel odbiera dostęp. Zaproszony po przyjęciu i zalogowaniu widzi listę oraz jej historię. Kanał zaproszeń i zasady ich wygaśnięcia: Q2; wiele list: Q3; odejście właściciela: Q4.

## Kryteria akceptacji
- F05-KA1 [test, ręcznie]: zaproszony B uzyskuje dostęp po przyjęciu zaproszenia, a bez zaproszenia C go nie ma.
- F05-KA2 [test]: uczestnik B może zaprosić inne konto zgodnie z rozstrzygnięciem Q2.
- F05-KA3 [test]: po odebraniu dostępu przez właściciela B nie może odczytać ani zmienić listy lub historii, także bez interfejsu (N1).
- F05-KA4 [test]: próba odebrania dostępu przez uczestnika B jest odrzucana również bez interfejsu (N2).
- F05-KA5 [ręcznie]: właściciel widzi wynik zaproszenia albo odebrania dostępu dopiero po wykonaniu operacji.

## Błędy i ochrona danych
Nieudane zaproszenie lub odebranie dostępu: komunikat, zachowany formularz i ręczne ponowienie; brak automatycznych prób. Nie ujawniać istnienia kont ani danych osobowych osobom nieuprawnionym; sposób identyfikacji określić w Q2. Nie umieszczać danych osobowych w adresach URL ani logach.

## Poza zakresem / ręcznie
Bez publicznego dostępu. Na trzech fikcyjnych kontach sprawdź zaproszenie, dalsze zaproszenie i odebranie uprawnienia.
