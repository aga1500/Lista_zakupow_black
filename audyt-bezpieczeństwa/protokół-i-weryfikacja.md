# PR2 — protokół i wyniki, 29.11.2026

Status: audyt niezakończony. Zakres: lokalny projekt testowy; aplikacja według README nie jest wdrożona. Skan zapisano przed poprawkami w `raport-agenta.md`. Nie sprawdzano produkcji ani danych prywatnych.

## 1. Protokół i stawka

Zawsze:

1. Klucz tajny w kodzie strony: wyciek umożliwiłby przejęcie danych wszystkich użytkowników.
2. RLS na tabelach: brak reguł może udostępnić dane użytkowników osobom mającym dostęp do API.
3. Dostęp bez logowania: obcy może odczytać lub zmienić prywatne listy użytkowników.
4. Dostęp do cudzych rekordów: obce konto może poznać lub zmienić listę albo historię właściciela.
5. Rejestracja i logowanie anonimowe: nieświadomie otwarta rejestracja pozwala obcej osobie uzyskać uprawnienia zalogowanego.
6. Dane syntetyczne: prawdziwe dane w środowisku testowym mogą trafić do agentów lub osób testujących.
7. Warunki reguł RLS: zbyt szeroka reguła może ujawnić listy innych użytkowników mimo włączonego RLS.
8. Sekrety w repozytorium i historii: ujawniony klucz może dać osobie postronnej dostęp do danych wszystkich użytkowników.

Wyrywkowo:

9. Uprawnienia ról po zmianach GRANT: nadanie ich niewłaściwej roli może otworzyć dane osobom postronnym.
10. Widoki i funkcje omijające RLS: błędna funkcja może ujawnić lub zmienić prywatne listy mimo polityk tabel; sprawdzić przed wdrożeniem, bo istnieją funkcje SECURITY DEFINER.
11. Storage: publiczny zasobnik mógłby ujawnić pliki użytkowników; obecnie brak potwierdzonego użycia przez aplikację.
12. Potwierdzenie e-maila i ważność linków: brak weryfikacji pozwoliłby utworzyć konto na cudzy adres; lokalnie potwierdzenie jest wyłączone, docelowe ustawienia trzeba ustalić przed produkcją.

## 2. Skan

Pełny oryginalny prompt i pełny raport agenta: `raport-agenta.md`. Rola agenta: wyłącznie czytelnik plików; bez zapytania do bazy i bez zmian.

## 3. Próby wykonane przez agenta prowadzącego

Przed próbą w wykazie okien Chrome nie było okna oznaczonego incognito. Otworzono nowe okno incognito. Pierwsza próba wejścia na `http://127.0.0.1:5173/` zakończyła się `ERR_CONNECTION_TIMED_OUT` wskutek ograniczeń środowiska, bez odpowiedzi HTTP. Po uruchomieniu serwera poza ograniczeniem, wyłącznie na localhost, z celowo fikcyjnym kluczem publikowalnym, otwarto `http://127.0.0.1:5174/` i `http://127.0.0.1:5174/lista`: oba widoki pokazały formularz konta, bez list. Kod statusu i odpowiedź Network nie zostały ustalone. Klucz był nieprawidłowy, więc wynik nie dowodzi izolacji bazy. Okno zamknięto.

Nie przeprowadzono próby rejestracji, logowania na konta A i B ani odczytu rekordu A z B. Nie ustalono statusu i treści odpowiedzi z Network. Faktyczną samodzielną próbę właścicielki oraz próby z poprawnym lokalnym kluczem, wyłącznie na fikcyjnych danych, należy jeszcze wykonać. Nie jest rzetelne przedstawiać prób agenta jako własnych prób właścicielki.

## 4. Raport do powtórzenia

Wszystkie wiersze mają datę 29.11.2026. „Otwarte” oznacza: wykonać przed pokazaniem aplikacji testerom lub publikacją; wyników dotychczasowych prób nie należy uzupełniać domysłami.

| Nr | Co i jak powtórzyć | Oczekiwane → obserwowane | Poprawka, commit, ponowny test |
| --- | --- | --- | --- |
| 1 | Na lokalnym stosie uruchom aplikację z poprawnym testowym kluczem publicznym; w DevTools Network obejrzyj nagłówek apikey żądania do API i kod klienta, bez zapisywania wartości. | Tylko klucz publiczny → agent przejrzał kod i walidator; rzeczywistego żądania nie sprawdzono. | Otwarte; przed testami z ludźmi sprawdzić Network. Poprawki, commita i ponownego testu brak. |
| 2 | W lokalnym Studio sprawdź listę tabel aplikacji i włączenie RLS, porównaj z migracjami. | RLS na każdej tabeli danych → agent znalazł włączenie w migracjach 13 tabel; aktywnej bazy nie sprawdzono. | Otwarte; przed testami z ludźmi sprawdzić rzeczywisty schemat. Poprawki, commita i ponownego testu brak. |
| 3 | Zamknij okna incognito, uruchom aplikację z prawidłowym lokalnym kluczem; w nowym incognito bez sesji otwórz `/` i `/lista`, w Network odczytaj odpowiedzi REST; sprawdź także bezpośrednie żądania. | Brak cudzych danych i odmowa lub puste wyniki → formularz konta z fikcyjnym kluczem; Network nie sprawdzono. | Otwarte; wykonać przed testami z ludźmi. Poprawki, commita i ponownego testu brak. |
| 4 | Na fikcyjnym koncie A utwórz prywatną listę; na innym koncie B w incognito spróbuj odczytać i zmienić jej rekord także bezpośrednio przez API. | Brak odczytu i zmiany → nie wykonano. | Otwarte; wykonać przed testami z ludźmi. Poprawki, commita i ponownego testu brak. |
| 5 | Sprawdź `supabase/config.toml` sekcję auth i ustawienia działającej usługi; spróbuj rejestracji fikcyjnego konta i logowania anonimowego. | Zgodnie z decyzją dla środowiska → w lokalnym pliku rejestracja włączona, anonimowe logowanie wyłączone; działania usługi nie sprawdzono. | Otwarte: potwierdzić lokalny zamiar i osobno ustalić docelowe ustawienia przed wdrożeniem. Poprawki, commita i ponownego testu brak. |
| 6 | Sprawdź `supabase/seed.sql` i fikcyjne fixture; właścicielka weryfikuje skład działającej bazy bez przekazywania agentowi prywatnych danych. | Wyłącznie dane fikcyjne → częściowy przegląd fixture przez agenta; zawartości bazy nie sprawdzono. | Otwarte; właścicielka sprawdza przed testami. Poprawki, commita i ponownego testu brak. |
| 7 | W lokalnym Studio przejrzyj wszystkie polityki SELECT, INSERT, UPDATE i DELETE oraz funkcje autoryzacyjne; wykonaj próby z punktów 3 i 4. | Wyłącznie dostęp według członkostwa → w migracjach agent nie znalazł dosłownego `using (true)`; działania wszystkich reguł nie sprawdzono. | Otwarte; sprawdzić przed testami z ludźmi. Poprawki, commita i ponownego testu brak. |
| 8 | Przejrzyj `.gitignore`, listę śledzonych plików i historię narzędziem maskującym wyniki, bez odczytu plików `.env`; podejrzenie sekretu zgłoś właścicielce bez jego ujawnienia. | Brak prawdziwych sekretów → ograniczony przegląd agenta wskazał fikcyjne atrapy; pełnej historii nie sprawdzono. | Otwarte; sprawdzić przed publikacją repozytorium. Poprawki, commita i ponownego testu brak. |

Wyrywkowe otwarte: 9 i 10 — przejrzeć efektywne uprawnienia i każdą dostępną funkcję SECURITY DEFINER przed wdrożeniem; 11 — sprawdzić zasobniki przed wdrożeniem albo wprowadzeniem plików; 12 — ustalić politykę potwierdzania i ważność linków przed wdrożeniem. Lokalna rejestracja z wyłączonym potwierdzeniem jest konfiguracją testową, nie dowodem bezpiecznej konfiguracji produkcji.

Weryfikacja fundamentu: `npm test` 13/13 po ponowieniu poza ograniczeniem localhost; pierwsza próba miała trzy błędy EACCES. To obejmuje testy F00 i konfiguracji, nie pełne N1–N4. N1–N3 i N4 wymagają osobnych prób dostępu, historii i błędu zapisu; N5 częściowo sprawdzono na fikcyjnej konfiguracji, bez kontroli danych bazy i pełnej historii.

## 5. Uzupełnienie lokalne — 12.12.2026

Zakres: odrębny stos `moje_zakupy_osobiste`, API i baza dostępne tylko na localhost, wyłącznie fikcyjne konta i dane. Odczyty metadanych bazy nie obejmowały zawartości list. Poniższe wyniki nie potwierdzają konfiguracji przyszłej produkcji ani nie zastępują pierwotnego protokołu.

| Nr | Wynik i ograniczenie |
| --- | --- |
| 1 | Częściowo: konfiguracja klienta dopuszcza klucz publiczny, a test jednostkowy odrzuca przykładowy klucz uprzywilejowany. Rzeczywistego żądania w Network nadal nie sprawdzono. |
| 2 | Metadane działającej bazy testowej wykazały RLS we wszystkich 14 tabelach schematu aplikacji. Nie sprawdzono w ten sposób innych środowisk ani tabel dodanych po tej próbie. |
| 3 | Bez sesji bezpośredni odczyt list nie zwrócił danych. Próba nie obejmuje Network w nowym oknie incognito ani wszystkich tabel i operacji. |
| 4 | Przeszły testy integracyjne produktów, współdzielenia, historii i osobistych koszyków na fikcyjnych kontach: obejmują m.in. odmowę obcemu i odebranemu uczestnikowi. Nie zastępują ręcznej próby Network na każdym zasobie. |
| 5 | W konfiguracji lokalnej rejestracja jest włączona, a logowanie anonimowe wyłączone; próba logowania anonimowego na stosie testowym została odrzucona. Rejestrację fikcyjnych kont wykonano w testach. Ustawienia docelowe pozostają otwarte. |
| 6 | Testy użyte w tej próbie tworzą fikcyjne konta i listy w odrębnym stosie. Nie odczytywano zawartości bazy użytkowniczki; właścicielka osobno ocenia dane środowisk, których będzie używać. |
| 7 | Odczytano polityki lokalnej bazy i wykonano próby z punktu 4. Polityki aplikacji przypisano roli authenticated; pełna ocena wszystkich kombinacji polityk i funkcji pozostaje otwarta. |
| 8 | Git nie wykazał śledzonych plików `.env` ani ich wariantów poza przykładami. Nie przeprowadzono skanu całej historii narzędziem maskującym; punkt pozostaje otwarty. |
| 9 | Częściowo: odczytano efektywne prawa SELECT, INSERT, UPDATE i DELETE do 14 tabel oraz EXECUTE funkcji `SECURITY DEFINER` dla ról anon i authenticated. Anon nie ma prawa SELECT do żadnej z tabel; authenticated nie ma bezpośredniego UPDATE produktów, kategorii ani list. W schemacie public nie było widoków zwykłych ani materializowanych. Pozostaje przegląd pozostałych praw anon, sekwencji oraz zgodności wszystkich praw authenticated z wymaganiami. |
| 10 | W lokalnych metadanych żadna funkcja `SECURITY DEFINER` schematu public nie miała uprawnienia EXECUTE dla anon; wszystkie miały pusty `search_path`. Uprawnienia authenticated różniły się między funkcjami publicznymi a wewnętrznymi. Nie jest to pełny przegląd treści i wszystkich ścieżek funkcji. |
| 11 | Nie sprawdzono zasobników Storage; pozostaje otwarte przed wdrożeniem lub obsługą plików. |
| 12 | Lokalne potwierdzanie adresu e-mail jest wyłączone w konfiguracji testowej. Docelową politykę potwierdzania i ważności linków należy ustalić i sprawdzić w docelowej usłudze. |

Wszystkie cztery uruchomione pliki testów integracyjnych przeszły. Nie uruchomiono testu na produkcji, nie sprawdzano rzeczywistych sekretów ani historii Git. Wcześniejszy stan z 29.11 pozostaje zapisem historycznym.

## 6. Dodatkowa kontrola lokalna — 12.12.2026

- **P1:** lokalny pośrednik sprawdził rodzaj nagłówka `apikey` w sześciu rzeczywistych żądaniach aplikacji na fikcyjnym koncie, w tym przy zapisie produktu: każde zawierało klucz publiczny. Wartości nie zapisywano. Próba nie obejmuje każdej ścieżki ani środowiska docelowego.
- **P5, P7, P9 i P10:** w odizolowanej bazie anon nie ma żadnego z praw SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES i TRIGGER do 14 tabel aplikacji; w schemacie public nie ma sekwencji ani widoków. Wcześniejszy odczyt wykazał RLS i brak EXECUTE dla anon na funkcjach `SECURITY DEFINER`. Przejrzano definicje tych funkcji: udostępnione zalogowanym sprawdzają sesję, własność lub dostęp do listy, także poprzez funkcje pomocnicze; funkcje wewnętrzne nie mają bezpośredniego EXECUTE dla authenticated. Dziewięć dodatkowych testów integracyjnych konta, list, kolejności, usuwania, czyszczenia i zakupów przeszło. Nie jest to dowód poprawności wszystkich możliwych kombinacji uprawnień ani konfiguracji produkcji.
- **P8:** lokalny skan maskujący 306 tekstowych wersji plików osiągalnych z gałęzi, zdalnych gałęzi i tagów nie wykazał dopasowań do sprawdzonych wzorców kluczy prywatnych, wybranych tokenów i JWT z rolą uprzywilejowaną. Pominięto pliki `.env` i binarne; skan nie wykrywa wszystkich formatów sekretów. Osobne objęcie wszystkich lokalnych referencji wykazało klucz prywatny lokalnego serwera testowego w wewnętrznej referencji roboczej Codex; nie wystąpił w przeskanowanej historii gałęzi, zdalnych gałęzi ani tagów. Wartości nie wypisywano. Przed ewentualnym udostępnianiem lokalnych referencji lub katalogu testowego należy uwzględnić to odkrycie; referencji nie usuwano.
- **P11:** kod aplikacji nie zawiera znalezionych wywołań klienta Storage ani przesyłania plików; izolowany stos nie ma tabeli `storage.buckets`, więc nie pozwala ocenić konfiguracji zasobników. Środowisko docelowe pozostaje do sprawdzenia.
- **P12:** nie wybrano ani nie sprawdzono docelowej usługi uwierzytelniania; lokalnie potwierdzenie adresu pozostaje wyłączone. Politykę docelową musi ustalić właścicielka i zweryfikować przed użyciem prawdziwych danych.

Wyniki pozostają lokalne i częściowe. Nie badano konfiguracji produkcji ani cudzych danych; audyt przed wdrożeniem wymaga kontroli faktycznych usług i ich efektywnych uprawnień, a także ponownej oceny funkcji po zastosowaniu migracji w środowisku docelowym.

## 7. Wniosek z 29.11.2026

Nie ma podstaw do stwierdzenia rozbieżności: agent nie wykonywał próby przeglądarkowej, a sprawdzenie formularza z fikcyjnym kluczem nie weryfikuje jego twierdzenia o uprawnieniach `anon`. Przy kolejnych zmianach najpierw zachowam raport statyczny, a następnie wykonam osobno powtarzalne próby na działającym środowisku testowym, dwóch fikcyjnych kontach i w świeżym oknie incognito; dopiero po nich ocenię skuteczność zabezpieczeń.
