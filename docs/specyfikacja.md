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
| Produkt: nazwa, kategoria, kolejność, wybranie, ilość, jednostka szt./kg | użytkownik; uczestnicy listy | planowanie zakupów |
| Osobisty koszyk: produkt i jego oznaczenie przez daną osobę | dana osoba z dostępem do listy | oznaczanie własnych zakupów |
| Kopia historyczna: lista źródłowa, data zakupów, kategoria ostatnia lub zapisana na życzenie, kopia kategorii i produktów | aplikacja zapisuje na polecenie lub przy zakończeniu; uczestnicy listy | ponowne wykorzystanie zakupów |

Historia jest kopią; jej wczytanie nie zmienia zapisanej kopii. Nazwy historii zawierają datę i numer kolejny według DEC-21. Żadne pole nie jest przekazywane do AI. Usuwanie danych: Q4.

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
- DEC-3: własna albo przykładowa lista domyślna; wczytanie historii tworzy prywatną kopię zgodnie z DEC-16.
- DEC-4: ostatnia lista zapisuje się przy zakończeniu zakupów; do pięciu dodatkowych kopii na życzenie, z potwierdzeniem zastąpienia najstarszej przy limicie; historia jest wspólna.
- DEC-5: po wczytaniu produkty są wybrane zgodnie z kopią, ale żaden nie jest w koszyku; kategorie i produkty wewnątrz nich można przestawiać.
- DEC-6: po sprawdzeniu brakujące produkty są na górze w kategoriach i wyróżnione, a produkty w koszyku poniżej w kategoriach.
- DEC-7: dołączanie zdjęć produktów z aparatu telefonu lub galerii należy do nice-to-have (decyzja właścicielki, 22.11.2026).
- DEC-8: zakupy można zakończyć z brakującymi produktami; przed zakończeniem aplikacja pokazuje ostrzeżenie o brakach (decyzja właścicielki, 22.11.2026).
- DEC-9: logowanie jest dostępne przez adres e-mail i hasło oraz przez konto Google (decyzja właścicielki, 22.11.2026).
- DEC-10: uczestników można zapraszać przez adres e-mail lub link do zaproszenia (decyzja właścicielki, 22.11.2026).
- DEC-11: zaproszenie nie ma ustalonego terminu ważności; pozostaje ważne do wykorzystania lub cofnięcia (decyzja właścicielki, 22.11.2026).
- DEC-12: niewykorzystane zaproszenie może cofnąć właściciel listy albo osoba, która je utworzyła (decyzja właścicielki, 22.11.2026).
- DEC-13: uczestnicy wspólnej listy widzą nawzajem tylko swoje nazwy wyświetlane, bez adresów e-mail (decyzja właścicielki, 22.11.2026).
- DEC-14: po zakończeniu zakupów produkty pozostają na bieżącej liście, a ich oznaczenia „w koszyku” zostają usunięte (decyzja właścicielki, 22.11.2026).
- DEC-15: po zalogowaniu aplikacja otwiera listę wskazaną przez użytkownika jako domyślna (decyzja właścicielki, 22.11.2026).
- DEC-16: wczytanie historii tworzy prywatną kopię do edycji przez osobę, która ją wczytała; nie zmienia bieżącej listy pozostałych uczestników (decyzja właścicielki, 22.11.2026; zmienia wcześniejsze założenie DEC-3 o zastąpieniu listy).
- DEC-17: przy usuwaniu konta właściciela własność listy automatycznie przechodzi na uczestnika, który najwcześniej do niej dołączył; jeśli nie ma innych uczestników, lista i jej historia są usuwane razem z kontem (decyzja właścicielki, 22.11.2026).
- DEC-18: usunięcie konta obejmuje jego dane, w tym nazwę wyświetlaną i dane logowania, z uwzględnieniem wymagań wybranej usługi (decyzja właścicielki, 22.11.2026).
- DEC-19: ilość produktu w sztukach jest dodatnią liczbą całkowitą od 1 do 999 (decyzja właścicielki, 22.11.2026).
- DEC-20: ilość produktu w kilogramach wynosi od 0,01 do 999,99 kg, z dokładnością do 0,01 kg (decyzja właścicielki, 22.11.2026).
- DEC-21: nazwa historii ma format daty i numeru, np. `22.11.26-01`; numeracja zaczyna się od 01 każdego dnia (decyzja właścicielki, 22.11.2026).
- DEC-22: przy konflikcie jednoczesnej edycji tego samego produktu druga osoba otrzymuje ostrzeżenie i decyduje, czy nadpisać nowszą zmianę (decyzja właścicielki, 22.11.2026).
- DEC-23: przy zmianie jednostki produktu liczba pozostaje bez zmian, jeśli jest poprawna w nowej jednostce; w przeciwnym razie użytkownik podaje poprawną ilość przed zapisem (decyzja właścicielki, 22.11.2026).
- DEC-24: usunięcie produktu z wyboru usuwa jego oznaczenie „w koszyku”; po ponownym wybraniu produkt jest poza koszykiem (decyzja właścicielki, 22.11.2026).
- DEC-25: odebranie uczestnikowi dostępu automatycznie cofa niewykorzystane zaproszenia utworzone przez tego uczestnika do tej listy (decyzja właścicielki, 22.11.2026).
- DEC-26: dzienna numeracja nazw historii jest liczona osobno dla każdej listy według czasu polskiego (decyzja właścicielki, 22.11.2026).
- DEC-27: przy konflikcie jednoczesnego przestawiania tych samych kategorii albo produktów druga osoba otrzymuje ostrzeżenie i decyduje, czy nadpisać nowszą kolejność (decyzja właścicielki, 22.11.2026).
- DEC-28: ekran wyboru produktów korzysta z przycisków plus i minus; krok wynosi 1 dla sztuk i 0,1 dla kilogramów. Jednostkę można zmienić przy każdym produkcie, a nowy produkt domyślnie ma jednostkę szt. Po wyborze dostępny jest osobny podgląd listy, z którego można przejść do zakupów, wrócić do produktów lub otworzyć udostępnianie. Główne widoki mają dolną nawigację Produkty, Moja lista i Zakupy (decyzja właścicielki, 29.11.2026).
- DEC-29: przy zmianie jednostki na sztuki ilość niedopuszczalna dla sztuk zostaje automatycznie ustawiona na 1, np. 1,1 kg → 1 szt.; poprawna ilość pozostaje bez zmian. Decyzja zastępuje fragment DEC-23 wymagający ręcznej korekty niepoprawnej ilości (decyzja właścicielki, 29.11.2026).
- DEC-30: ilość produktu można wpisać z klawiatury po wybraniu liczby na liście; nadal dostępne są przyciski plus i minus oraz ograniczenia z DEC-19–20 (decyzja właścicielki, 29.11.2026).
- DEC-31: po przyjęciu zaproszenia aplikacja otwiera podgląd udostępnionej listy z wybranymi produktami; uczestnik może wrócić do wyboru i dodawania produktów (decyzja właścicielki, 11.12.2026).
- DEC-32: każda osoba ma osobne oznaczenia koszyka na wspólnej liście; zaproszony zaczyna z pustym koszykiem, a powrót do trwających zakupów zachowuje jego oznaczenia. Zakończenie zakupów czyści tylko koszyk osoby kończącej, a oznaczenia pozostałych pozostają bez zmian. Usunięcie produktu z wyboru czyści jego oznaczenia we wszystkich koszykach. Dotychczasowe wspólne oznaczenia zachowuje właścicielka listy. Decyzja uściśla DEC-14 i DEC-24 (decyzja właścicielki, 11.12.2026).
- DEC-33: produkt można trwale usunąć ze wspólnej listy po potwierdzeniu. Kategorię można przemianować lub po potwierdzeniu usunąć wraz z jej produktami; potwierdzenie informuje o skutku (decyzja właścicielki, 11.12.2026).
- DEC-34: w widoku kolejności można przeciągnąć wiersz kategorii lub produktu; na urządzeniu dotykowym wymaga to przytrzymania przez pół sekundy. Widok pokazuje przenoszony element i miejsce docelowe. Dostępna pozostaje alternatywa wyboru pozycji bez przeciągania (decyzja właścicielki, 11.12.2026).
- DEC-35: w nagłówku „Moje zakupy” prowadzi do wyboru produktów, a „Twoja lista” do podglądu listy zakupów (decyzja właścicielki, 11.12.2026).
- DEC-36: „Wyczyść listę” odznacza wszystkie produkty wybrane do zakupu na wspólnej liście i usuwa ich oznaczenia w koszykach uczestników; produkty i kategorie pozostają na liście. Opcja znajduje się obok ustawień listy oraz pod listą, a przed wykonaniem wymaga potwierdzenia (decyzja właścicielki, 12.12.2026).
- DEC-37: zmiany współdzielonej listy mają pojawiać się u pozostałych uczestników bez ręcznego przeładowywania strony (prośba właścicielki, 12.12.2026).
- DEC-38: osoba, która nie pamięta hasła, może poprosić o wiadomość umożliwiającą ustawienie nowego hasła. Aplikacja nie ujawnia, czy podany adres ma konto, i potwierdza zmianę dopiero po odpowiedzi usługi (decyzja właścicielki, 12.12.2026).
- DEC-39: po wybraniu logowania Google aplikacja prosi o wyświetlenie wyboru konta Google; ponowne podanie hasła zależy od sesji i ustawień Google (decyzja właścicielki, 12.12.2026).
- A1: sztuki dodatnie całkowite; kilogramy dopuszczają ułamki, np. 0,5. A2: kolejność wspólna. A3: historia jest niezmienną kopią przy edycji wczytanej listy. A4: błąd zapisu zachowuje wpisy i nie pokazuje sukcesu. A5: dostęp po zalogowaniu i zaproszeniu. A1–A5 zaakceptowane przez właściciela 15.11.2026.

## 12. Pytania otwarte i ryzyka
- Q1 (F04, F06): zakończenie zakupów z brakami, ostrzeżenie i stan bieżącej listy po zakończeniu rozstrzygnięto w DEC-8 i DEC-14; zapis ostatniej listy określa DEC-4.
- Q2 (F01, F05): sposoby logowania i zapraszania, ważność i cofanie zaproszeń oraz widoczność uczestników rozstrzygnięto w DEC-9–DEC-13.
- Q3 (F02, F05, F06): wybór listy domyślnej i wczytanie historii rozstrzygnięto w DEC-15 i DEC-16.
- Q4 (F01, F05): decyzje o usunięciu konta, przekazaniu własności i usunięciu danych zapisano w DEC-17 i DEC-18; procedurę oraz warunki usług należy sprawdzić przed prawdziwymi danymi.
- Q5 (F03, F06): zakresy ilości, nazwy historii, konflikt jednoczesnej edycji produktu i zmianę jednostki rozstrzygnięto w DEC-19–DEC-23.
- R1: zakres może nie zmieścić się w 14 dniach. R2: brak testów z użytkownikami. R3: wspólna edycja może powodować konflikty lub utratę zmian, dopóki Q5 nie zostanie rozstrzygnięte. R4: produktowe potrzeby i dane dostępowe mogą zwiększyć zakres ochrony danych.

## 13. Jak budować z tą specyfikacją
Najpierw właściciel rozstrzyga Q1–Q5, akceptuje wynik i organizuje osobne środowisko testowe. Faza A: na najwyższym poziomie przygotuj `docs/plan.md`, wybierz technologie, zaplanuj kolejność, migracje, reguły dostępu, odzyskiwanie po błędzie i testy; nie zgaduj odpowiedzi na Q. Faza B: jedna karta na sesję, czytaj AGENTS.md, kartę, wskazane sekcje i odpowiednią część planu. Faza C: na najwyższym poziomie zweryfikuj każdą kartę i całe MVP względem kryteriów i N1–N5. Następnie testy z ludźmi i decyzja właściciela o publikacji.

Zawartość projektu: prototyp `index.html`, kierunek `design.md`, specyfikacja, karty funkcji, `AGENTS.md`, `CLAUDE.md`, `README.md`; po planowaniu także `docs/plan.md`. Repozytorium Git nie zostało jeszcze utworzone.
