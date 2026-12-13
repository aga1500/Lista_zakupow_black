# Moje zakupy

Repozytorium zawiera prototyp i aplikację do tworzenia oraz współdzielenia list zakupów. Publiczny podgląd działa w GitHub Pages i korzysta z osobnego projektu testowego Supabase. Weryfikacja MVP i usług docelowych nie jest zakończona; podgląd nie jest produkcją i należy korzystać w nim wyłącznie z fikcyjnych danych.

## Jak uruchomić

Aplikacja React jest budowana przez Vite. Do lokalnych testów potrzebne są Git, Docker, npm i Node.js zgodny z Vite (linia 20 od 20.19.0 lub wersja od 22.12.0). Testy projektu wykonano z Node.js 26.13.1.

1. W katalogu projektu zainstaluj zależności: `npm ci`.
2. Uruchom Docker i lokalny Supabase: `npx supabase start`. Zastosuj migracje: `npx supabase migration up --local`. Sprawdź, czy porty kontenerów są dostępne tylko lokalnie.
3. Przekaż procesowi zmienne `APP_ENV`, `SUPABASE_URL` i `SUPABASE_PUBLISHABLE_KEY`: odpowiednio środowisko testowe, lokalny adres Supabase i jego publiczny klucz. Wartości konfiguruje właściciel; proces nie odczytuje plików `.env`.
4. Uruchom `npm run dev` i otwórz adres wyświetlony w terminalu. Domyślny port Vite to 5173; jeśli jest zajęty, może zostać wybrany inny. Serwer nasłuchuje na `127.0.0.1`.
5. `npm run build` tworzy pliki w `dist/` i wymaga tych samych zmiennych. Kontrole uruchamia `npm test`.

**Supabase i hosting:** lokalne testy wymagają lokalnego Supabase. Osobny tryb budowania `preview` wymaga adresu projektu `https://…supabase.co`, publicznego klucza oraz ścieżki podglądu; nie służy do uruchomienia serwera deweloperskiego. Podgląd korzysta z oddzielnego projektu testowego i fikcyjnych danych. Właścicielka potwierdziła jego uruchomienie; agent nie weryfikował bezpośrednio całej konfiguracji usług.

Ręczny workflow `.github/workflows/sprawdz-podglad.yml` uruchamia testy i buduje artefakt, ale **nie publikuje strony**. Wymaga zmiennych repozytorium `SUPABASE_PREVIEW_URL` i `SUPABASE_PREVIEW_PUBLIC_KEY`, zawierających wyłącznie adres oraz klucz publiczny odrębnego projektu testowego. Ścieżkę zasobów wyprowadza z nazwy repozytorium. Kluczy uprzywilejowanych, danych kont i haseł nie wolno umieszczać w tych zmiennych ani w artefakcie.

Przed szerszym udostępnieniem trzeba sprawdzić docelowy projekt i migracje, reguły dostępu oraz adresy powrotne uwierzytelniania. GitHub Pages udostępnia pliki statyczne; wysyłka zaproszeń e-mail wymaga osobnego punktu serwerowego lub funkcji Edge oraz poczty. Bez skonfigurowanego punktu wysyłka e-mail jest niedostępna. Należy też zweryfikować warunki usług i przeprowadzić testy w środowisku docelowym. Szczegóły poczty opisano poniżej.

Workflow `Publikuj podgląd` uruchamia się ręcznie w GitHub Actions po ustawieniu GitHub Pages na źródło GitHub Actions oraz zmiennych repozytorium `SUPABASE_PREVIEW_URL` i `SUPABASE_PREVIEW_PUBLIC_KEY`. Ten ostatni musi być wyłącznie kluczem publicznym. Należy też skonfigurować adres witryny i adresy przekierowania w testowym projekcie Supabase. Podgląd jest publiczny; używaj wyłącznie fikcyjnych danych. Decyzje Q4 zapisano w specyfikacji, ale przed prawdziwymi danymi trzeba jeszcze sprawdzić procedurę i warunki usług.

## Co sprawdzono, a czego nie

- 13.12.2026 właścicielka zgłosiła poprawny wynik testu wyboru konta Google po publikacji oraz przyjęcia zaproszenia po zalogowaniu przez Google. Szczegółowego przebiegu tych prób ani testu czytnika ekranu nie przekazano.
- Według planu właścicielka zgłosiła również pomyślny test odzyskiwania hasła; szczegółowy przebieg, osobne sprawdzenie awarii i dostępności nie zostały udokumentowane. Po zmianie wyboru konta Google zapisano wynik 19 testów projektu i kontroli typów.
- Według `docs/plan.md`, stan na 12.12.2026: właścicielka potwierdziła w podglądzie rejestrację, logowanie i potwierdzenie konta oraz dostarczenie zaproszenia i dołączenie drugiego konta. Nie udokumentowano pełnej próby odebrania dostępu po ostatnich zmianach ani wszystkich widoków.
- Właścicielka porównała wybrane metadane, polityki, uprawnienia i definicje funkcji projektu podglądu z lokalną bazą. Wyniki i ograniczenia są w planie i `audyt-bezpieczeństwa/`; nie zastępują pełnego audytu działania API ani ustawień usług.
- 12.12.2026 lokalnie przeszedł zestaw 17 testów i kontrola typów. Test integracyjny odzyskiwania hasła sprawdził fikcyjne konto, wiadomość, zmianę hasła i ponowne logowanie przez usługi testowe; nie obejmował interfejsu React, czytnika ani usługi zdalnej.
- Kopię i odtwarzanie sprawdzono częściowo na fikcyjnych danych w odizolowanych kontenerach. Eksport ze zdalnego projektu i pełne odtworzenie, w tym logowanie, pozostają do sprawdzenia; zobacz `docs/kopia-zapasowa-free.md`.
- 29.11.2026: `npm test` przeszedł 13/13 po ponowieniu z dostępem do localhost. W ograniczonym środowisku trzy testy wcześniej zakończyły się błędem połączenia `EACCES`.
- Według `docs/plan.md` sprawdzono lokalnie m.in. izolację kont i odebranie dostępu, historię, wybrane przypadki awarii oraz główną ścieżkę na fikcyjnych danych. Zakres i ograniczenia prób opisano w planie; nie są to nowe testy wykonane przy pisaniu README.
- Otwarte pozostają m.in. pełna ocena dostępności, wybrane próby błędów, niezawodność poczty i weryfikacja konfiguracji usług przed szerszym udostępnieniem.
- Wcześniejszy audyt statycznie przeanalizował migracje i wybrane fragmenty historii Git. Znaleziono deklaracje RLS w migracjach oraz fikcyjne ciągi testowe; nie sprawdzono efektywnych uprawnień działającej bazy ani całej historii sekretów.
- Według raportu właścicielki w Chrome, w lokalnym środowisku na fikcyjnych danych, sprawdzono wejście bez logowania, rejestrację, bezpośredni odczyt i zmianę cudzej listy oraz przyznanie i odebranie dostępu. Konto bez uprawnień nie otrzymało danych ani nie zmieniło listy, a po odebraniu dostępu ponowny odczyt nie zwrócił danych. Próby odtwarzały sposób działania finalnej aplikacji w środowisku testowym; nie potwierdzają konfiguracji produkcyjnej.
- Pierwsza próba otwarcia aplikacji zakończyła się przekroczeniem czasu połączenia; po ponownym uruchomieniu serwera formularz konta pojawił się na stronie głównej i `/lista`. W opisanej osobno próbie użyto nieprawidłowego klucza testowego, więc sama ta próba nie potwierdziła autoryzacji bazy. Nie poprawiano kodu ani uprawnień w ramach audytu. Pełna kontrola funkcji RPC i efektywnych uprawnień pozostaje otwarta.

## Co zrobił agent, a co ja

**Moje decyzje:** dopuściłam samodzielną rejestrację użytkowników i przyjęłam, że logowanie anonimowe ma być wyłączone. Ustaliłam, że audyt odbędzie się na fikcyjnych danych, bez przekazywania agentowi sekretów. Zdecydowałam też, że agent najpierw przygotuje raport bez zmian w kodzie i bazie oraz nie nada uprawnień bez mojej zgody.

**Praca agenta:** agent przeanalizował kod klienta i walidację klucza publicznego, sprawdził migracje pod kątem RLS i uprawnień oraz przygotował raport z ograniczeniami audytu. Przygotował również szkic README i uruchomił testy projektu, które po ponowieniu z dostępem do localhost przeszły 13/13.

Przy kolejnych zmianach w aplikacji wprowadzę obowiązkową dwuetapową kontrolę bezpieczeństwa. Najpierw zlecę agentowi analizę kodu, migracji i polityk dostępu bez wprowadzania zmian. Następnie samodzielnie wykonam próby w świeżym oknie incognito oraz na dwóch fikcyjnych kontach, zapisując statusy HTTP, odpowiedzi Network i stan danych właściciela. Dopiero po porównaniu obu źródeł informacji zdecyduję, czy konieczna jest poprawka.

## Dokumentacja

Wnioski z pracy z agentem: `.trail/learnings/` (Trail-code).

## Kontrole lokalne

Zainstaluj Node.js z obsługą wbudowanego modułu `node:test` oraz Git, a następnie zależności poleceniem `npm ci`. W katalogu projektu uruchom:

```sh
npm test
```

Kontrole nie wymagają usługi zewnętrznej ani danych produkcyjnych. Test uruchomienia łączy się z lokalnym serwerem HTTP i wymaga dostępu do localhost. Dane A, B i C w `test/fixtures/fundament.json` są wyłącznie fikcyjne; nie są kontami logowania.

Integracyjny test konta wymaga uruchomionego lokalnego Supabase, ustawień opisanych poniżej oraz jego lokalnego klucza publicznego. Po ustawieniu zmiennych uruchom `node --test test/integracja-auth.cjs`. Test tworzy fikcyjne konto w lokalnej bazie i pozostawia je tam. Logowanie Google wymaga osobnej konfiguracji testowego dostawcy OAuth; wynik próby w podglądzie opisano wyżej.

Test list `node --test test/integracja-lista.cjs` wymaga tych samych ustawień oraz zastosowanej lokalnie migracji F02 (`npx supabase migration up --local`). Tworzy fikcyjne konta i listy, które pozostają w lokalnej bazie; nie używaj do niego środowiska produkcyjnego.

Test produktów `node --test test/integracja-produkty.cjs` wymaga lokalnego stosu i migracji F03. Sprawdza ilości, izolację oraz konflikt dwóch sesji; utworzone fikcyjne dane pozostają w lokalnej bazie.

Test koszyka `node --test test/integracja-zakupy.cjs` wymaga lokalnego stosu i migracji F04. Sprawdza dostęp, wersjonowanie i czyszczenie koszyka po usunięciu produktu z wyboru; tworzy fikcyjne dane w lokalnej bazie.

Test współdzielenia `node --test test/integracja-udostepnianie.cjs` wymaga lokalnego stosu i migracji F05. Sprawdza zaproszenia, dostęp uczestnika i jego odebranie; tworzy fikcyjne dane w lokalnej bazie. Testy `test/integracja-zaproszenie-email.cjs` i `test/integracja-usuwanie-konta.cjs` sprawdzają lokalną pocztę i usunięcie fikcyjnego konta. Lokalna poczta testowa przyjmuje tylko adresy w domenie `example.test`; wiadomości przechwytuje Mailpit. Test usuwania wymaga dostępu do lokalnego kontenera bazy.

Test historii `node --test test/integracja-historia.cjs` wymaga lokalnego stosu i migracji F06. Sprawdza limit kopii, wczytywanie, dostęp oraz zakończenie zakupów; tworzy fikcyjne dane w lokalnej bazie.

Test kolejności `node --test test/integracja-kolejnosc.cjs` wymaga lokalnego stosu i migracji F07. Sprawdza wspólną kolejność, konflikty i uprawnienia na fikcyjnych danych.

## Środowiska i konfiguracja

Właściciel organizuje osobne środowiska testowe i produkcyjne, z oddzielnymi usługami, danymi i danymi dostępowymi. Agent pracuje wyłącznie w środowisku testowym na fikcyjnych danych. Właściciel sam ustawia sekrety w docelowym środowisku; nie przekazuje ich agentowi ani nie umieszcza w repozytorium. Lokalne pliki `.env` i ich warianty są ignorowane przez Git. `.env.example` zawiera wyłącznie nazwy wymaganych ustawień, bez wartości.

Walidator `src/konfiguracja.cjs` sprawdza konfigurację przed uruchomieniem, budowaniem i podglądem szkieletu. Przyjmuje wyłącznie środowisko `test` oraz lokalny adres usługi. Pliki `.env` nie są odczytywane; zmienne przekazuje proces uruchamiający. Przykład uruchomienia w PowerShell, z fikcyjnymi wartościami:

```powershell
$env:APP_ENV = 'test'
$env:SUPABASE_URL = 'http://127.0.0.1:54321'
$env:SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_fikcyjny'
npm run dev
```

Serwer nasłuchuje na `127.0.0.1`. Do logowania potrzebny jest publiczny klucz lokalnego testowego Supabase; fikcyjny klucz z przykładu pozwala uruchomić szkielet, ale nie uwierzytelnia. Publiczny adres i klucz trafiają do przeglądarki. Zmienne o prefiksie `MOJE_ZAKUPY_PUBLIC_` również mogą do niej trafić, dlatego nie wolno umieszczać w nich sekretów. Supabase CLI zainstalowano lokalnie w projekcie. Po zmianie ustawienia Docker Desktop sprawdzono przez `docker ps`, że porty testowego stosu są publikowane na localhost. Samo wskazanie localhost w konfiguracji klienta nie ogranicza publikacji portów przez Docker. Przed użyciem prawdziwych danych właściciel musi sprawdzić procedurę usunięcia konta, warunki usług oraz region danych.

## Docelowa poczta SMTP

Przed użyciem prawdziwych danych właścicielka samodzielnie sprawdza dostawcę, region, warunki usług i procedurę usuwania danych oraz konfiguruje serwer. Przygotowany `npm run serwer:zaproszenia` nasłuchuje wyłącznie na `127.0.0.1`; serwer HTTPS aplikacji musi przekazywać ścieżkę `/api/zaproszenie` do tego procesu, zachowując metodę, nagłówek `Origin` i `Authorization`. Nie zapisuj nagłówków uwierzytelnienia, treści żądań ani wiadomości w logach pośrednika. Samo przyjęcie wiadomości przez SMTP nie potwierdza jej dostarczenia.

Proces otrzymuje ustawienia z otoczenia, nie odczytuje plików `.env`. Wymagane są nazwy `F05_APP_ORIGIN` (dokładny adres HTTPS aplikacji bez ścieżki), `F05_SUPABASE_URL` (adres HTTPS usługi), `F05_SUPABASE_PUBLIC_KEY` (wyłącznie klucz publiczny), `F05_SMTP_HOST`, `F05_SMTP_PORT`, `F05_SMTP_SECURITY` (`tls` albo `starttls`), `F05_SMTP_USER`, `F05_SMTP_PASSWORD` i `F05_SMTP_FROM`. Opcjonalny `F05_APP_PATH` określa ścieżkę aplikacji, np. `/nazwa-repozytorium/`, a `F05_SERWER_PORT` wybiera port lokalny procesu. Podgląd otrzymuje publiczny adres zaufanego serwera HTTPS przez `PUBLIC_INVITE_API_URL` (w workflow: zmienna `PREVIEW_INVITE_API_URL`); serwer dopuszcza wyłącznie skonfigurowane źródło aplikacji. Klucze uprzywilejowane i hasło SMTP nie mogą trafić do przeglądarki, repozytorium ani logów. Docelowy dostawca i jego warunki wymagają weryfikacji przed szerszym udostępnieniem.

Przygotowano też `supabase/functions/wyslij-zaproszenie` dla środowiska Edge. Funkcja wymaga ustawień `F05_*`, które właścicielka wprowadza samodzielnie jako sekrety funkcji, oraz publicznego adresu funkcji w `PREVIEW_INVITE_API_URL`. Dla Gmaila przygotowano wariant TLS na porcie 465. Właścicielka potwierdziła otrzymanie zaproszenia w podglądzie i dołączenie drugiego konta. Jedna udana próba nie potwierdza niezawodności dostarczania ani limitów usługi.
