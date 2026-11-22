# Specyfikacja MVP — Moje zakupy

Status: wersja robocza do planowania; pytania Q1–Q5 blokują wskazane funkcje. Źródła: `../index.html` (prototyp), `../design.md` (kierunek wyglądu) oraz decyzje właściciela z rozmowy 15.11.2026. Prototyp jest wzorem przepływu, nie gotową aplikacją.

## 1. Cel i użytkownicy
Kilka osób wspólnie przygotowuje listę, używa jej podczas zakupów i odtwarza wcześniejsze zakupy. Dostępny czas: 14 dni. Nie potwierdzono, czy pierwsi użytkownicy pracują na prawdziwych danych.

## 2. Co pokazały testy
Nie przekazano wyników testów. Wszystkie hipotezy użyteczności pozostają niesprawdzone; przed publikacją należy sprawdzić główną ścieżkę z użytkownikami.

## 3. Zakres MVP
Konto, wybór własnej albo przykładowej listy domyślnej, kategorie i produkty, ilości szt./kg, wspólna edycja i zapraszanie, odhaczanie zakupów i podział na braki oraz produkty w koszyku, zapisywanie ostatniej listy i pięciu list historycznych, wczytywanie historii, kolejność kategorii i produktów. Poza zakresem: płatności, AI i funkcje zdrowotne, niewynikające z materiałów. Realizacja pełnego zakresu w 14 dni jest ryzykiem, nie gwarancją; zakres może zmienić tylko właściciel.

**Nice-to-have — później:** możliwość dołączania zdjęć do produktów bezpośrednio z aparatu telefonu lub przez wybór zdjęcia z galerii. Funkcja nie jest wymagana do realizacji MVP; jej szczegóły zostaną ustalone przed włączeniem do zakresu budowy.

## 4. Role i uprawnienia
Właściciel tworzy i edytuje listę, zaprasza, odbiera uczestnikom dostęp. Uczestnik widzi i edytuje listę, korzysta ze wspólnej historii i zaprasza innych. Osoba bez dostępu nie może czytać ani zmieniać listy. Uprawnienia dotyczą również historii i udostępniania. Zasady usuwania konta, zaproszeń i konfliktów pozostają otwarte poniżej.

## 5. Ekrany i ścieżki
- E1 Konto i logowanie → E2 Pierwsze uruchomienie: własna lub przykładowa lista.
- E3 Produkty i kategorie → E4 Lista zakupów → E5 Zakupy: zaznaczenie produktów w koszyku, sprawdzenie braków, zakończenie.
- E6 Historia: ostatnia lista i maksymalnie pięć zapisanych na życzenie; wybór → ostrzeżenie → wczytanie.
- E7 Dostęp do listy: uczestnicy, zapraszanie i odebranie dostępu przez właściciela.
Główna ścieżka: konto → lista → produkty i ilości → opcjonalne udostępnienie → zakupy → zakończenie → ewentualne wczytanie historii.

## 6. Model danych
Wszystkie dane są zwykłe, chyba że oznaczono inaczej; treść wpisywana przez użytkownika może zawierać dane osobowe i powinna być traktowana jako prywatna. Szczegóły i granice wartości do planu lub pytań otwartych.

| Encja i pola | Kto ustala / widzi | Cel |
|---|---|---|
| Konto: identyfikator, dane logowania według wybranej usługi (osobowe) | usługa logowania i użytkownik; widoczność uczestnikom zależy od Q2 | rozpoznanie użytkownika, dostęp |
| Lista: identyfikator, właściciel, uczestnicy i ich uprawnienia, status domyślnej | aplikacja i użytkownicy; uczestnicy listy | wspólna lista i kontrola dostępu |
| Kategoria: nazwa, kolejność, lista | użytkownik; uczestnicy listy | porządkowanie produktów |
| Produkt: nazwa, kategoria, kolejność, wybranie, ilość, jednostka szt./kg, stan w koszyku | użytkownik; uczestnicy listy | planowanie i realizacja zakupów |
| Kopia historyczna: lista źródłowa, data zakupów, kategoria ostatnia lub zapisana na życzenie, kopia kategorii i produktów | aplikacja zapisuje na polecenie lub przy zakończeniu; uczestnicy listy | ponowne wykorzystanie zakupów |

Historia jest kopią; jej wczytanie nie zmienia zapisanej kopii. Nazwy historii odpowiadają datom zakupów. Obsługa identycznych dat: Q5. Żadne pole nie jest przekazywane do AI. Usuwanie danych: Q4.

## 7. Ochrona danych i bezpieczeństwo
Poziom P1: konta i prywatne treści. Użytkownik powinien otrzymać informację o danych i sposobie usunięcia konta; jej treść i procedura zależą od Q4 oraz dostawcy. Usługi i ich region UE oraz aktualne warunki należy sprawdzić przed prawdziwymi danymi.

- N1: Tylko aktualnie uprawnione konto może czytać lub zmieniać listę i jej historię; test dwóch kont i próby bezpośredniego dostępu po odebraniu uprawnienia.
- N2: Tylko właściciel odbiera dostęp uczestnikom; test bezpośredniej próby przez uczestnika.
- N3: Wczytanie historii nie zmienia zapisanej kopii; test edycji po wczytaniu i ponownego odczytu kopii.
- N4: Potwierdzenie zapisu pojawia się tylko po jego zakończeniu; test błędu zapisu.
- N5: Dane produkcyjne i sekrety nie trafiają do kodu ani testów; przegląd zmian i środowiska.

Kontrola każdej funkcji: zweryfikuj jej kryteria i N1–N5, izolację kont, brak prawdziwych danych i sekretów w zmianach, błędy zapisu i zachowanie wpisów. Agent używa wyłącznie fikcyjnych danych i oddzielnego środowiska; dane produkcyjne i klucze pozostają u właściciela. W razie rozważania danych wrażliwych najpierw ograniczyć ich zakres i skonsultować ochronę danych.

## 8. Założenia techniczne
Proponowany kierunek zaakceptowany w szkielecie: aplikacja webowa, wspólna baza i zewnętrzna usługa logowania; szczegóły wybiera plan techniczny. Nie tworzyć własnego systemu haseł. Zasady dostępu obowiązują na serwerze lub w bazie, niezależnie od interfejsu. Odrębne środowiska testowe i produkcyjne.

## 9. Wymagania ogólne
Interfejs po polsku, dostosowany do telefonu, dostępny klawiaturą i czytnikiem ekranu; przesuwanie palcem ma mieć alternatywę dostępną bez gestu. Należy pokazywać stany puste i błędy. `../design.md` opisuje inspirację WHOOP i zawiera także metryki zdrowotne niepasujące do listy zakupów: używać go jako kierunku wizualnego, a zmiany dokumentu uzgodnić osobno. Nie przedstawiać prototypowego udostępniania jako działającego.

## 10. Funkcje
F00 fundament; F01 konto; F02 lista domyślna; F03 produkty i jednostki; F04 zakupy; F05 współdzielenie; F06 historia; F07 kolejność. Zależności i sprawdzalne kryteria w `funkcje/`. Wysokie: F00–F06 (dostęp, usługa, dane lub złożona logika); F07 średnia. Faza A i C: najwyższy poziom rozumowania; wysokie karty: wysoki, F07: średni. Zakres i kolejność zostały pokazane właścicielowi; nie stanowią gwarancji harmonogramu.

## 11. Decyzje i założenia
- DEC-1: 14 dni; kilka osób na wspólnej liście, każda z kontem.
- DEC-2: każdy uczestnik edytuje i zaprasza; właściciel odbiera dostęp.
- DEC-3: własna albo przykładowa lista domyślna; wczytanie historii zastępuje aktualną po ostrzeżeniu.
- DEC-4: ostatnia lista zapisuje się przy zakończeniu zakupów; do pięciu dodatkowych kopii na życzenie, z potwierdzeniem zastąpienia najstarszej przy limicie; historia jest wspólna.
- DEC-5: po wczytaniu produkty są wybrane zgodnie z kopią, ale żaden nie jest w koszyku; kategorie i produkty wewnątrz nich można przestawiać.
- DEC-6: po sprawdzeniu brakujące produkty są na górze w kategoriach i wyróżnione, a produkty w koszyku poniżej w kategoriach.
- DEC-7: dołączanie zdjęć produktów z aparatu telefonu lub galerii należy do nice-to-have (decyzja właścicielki, 22.11.2026).
- A1: sztuki dodatnie całkowite; kilogramy dopuszczają ułamki, np. 0,5. A2: kolejność wspólna. A3: historia jest niezmienną kopią przy edycji wczytanej listy. A4: błąd zapisu zachowuje wpisy i nie pokazuje sukcesu. A5: dostęp po zalogowaniu i zaproszeniu. A1–A5 zaakceptowane przez właściciela 15.11.2026.

## 12. Pytania otwarte i ryzyka
- Q1 (F04, F06): co dokładnie oznacza zakończenie zakupów i czy można je wykonać z brakującymi produktami?
- Q2 (F01, F05): sposób zapraszania, identyfikowania uczestników i logowania; czas życia i cofanie zaproszeń.
- Q3 (F02, F05, F06): jak użytkownik wybiera listę domyślną przy udziale w kilku listach oraz czy wczytanie zastępuje listę wspólną wszystkim uczestnikom?
- Q4 (F01, F05): usunięcie konta właściciela, przekazanie własności i usuwanie danych; procedura przed prawdziwymi danymi.
- Q5 (F03, F06): zakres ilości kg i szt., precyzja kg, zasady nazw przy tej samej dacie i jednoczesnych zmian kilku osób.
- R1: zakres może nie zmieścić się w 14 dniach. R2: brak testów z użytkownikami. R3: wspólna edycja może powodować konflikty lub utratę zmian, dopóki Q5 nie zostanie rozstrzygnięte. R4: produktowe potrzeby i dane dostępowe mogą zwiększyć zakres ochrony danych.

## 13. Jak budować z tą specyfikacją
Najpierw właściciel rozstrzyga Q1–Q5, akceptuje wynik i organizuje osobne środowisko testowe. Faza A: na najwyższym poziomie przygotuj `docs/plan.md`, wybierz technologie, zaplanuj kolejność, migracje, reguły dostępu, odzyskiwanie po błędzie i testy; nie zgaduj odpowiedzi na Q. Faza B: jedna karta na sesję, czytaj AGENTS.md, kartę, wskazane sekcje i odpowiednią część planu. Faza C: na najwyższym poziomie zweryfikuj każdą kartę i całe MVP względem kryteriów i N1–N5. Następnie testy z ludźmi i decyzja właściciela o publikacji.

Zawartość projektu: prototyp `index.html`, kierunek `design.md`, specyfikacja, karty funkcji, `AGENTS.md`, `CLAUDE.md`, `README.md`; po planowaniu także `docs/plan.md`. Repozytorium Git nie zostało jeszcze utworzone.
