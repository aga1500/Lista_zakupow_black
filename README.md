# Moje zakupy — fundament

Repozytorium zawiera prototyp oraz aplikację z funkcjami F00–F07 przygotowanymi do lokalnych testów na fikcyjnych danych. Weryfikacja całego MVP i integracji usług docelowych nie jest zakończona; aplikacja nie jest wdrożona. Nie używaj jej ani prototypu do przechowywania prawdziwych danych.

## Jak uruchomić

Aplikacja React jest budowana przez Vite. Obecnie służy do lokalnych testów na fikcyjnych danych. Potrzebne są Git, Docker, npm i Node.js zgodny z Vite (linia 20 od 20.19.0 lub wersja od 22.12.0). Testy projektu wykonano z Node.js 26.13.1.

1. W katalogu projektu zainstaluj zależności: `npm ci`.
2. Uruchom Docker i lokalny Supabase: `npx supabase start`. Zastosuj migracje: `npx supabase migration up --local`. Sprawdź, czy porty kontenerów są dostępne tylko lokalnie.
3. Przekaż procesowi zmienne `APP_ENV`, `SUPABASE_URL` i `SUPABASE_PUBLISHABLE_KEY`: odpowiednio środowisko testowe, lokalny adres Supabase i jego publiczny klucz. Wartości konfiguruje właściciel; proces nie odczytuje plików `.env`.
4. Uruchom `npm run dev` i otwórz adres wyświetlony w terminalu. Domyślny port Vite to 5173; jeśli jest zajęty, może zostać wybrany inny. Serwer nasłuchuje na `127.0.0.1`.
5. `npm run build` tworzy pliki w `dist/` i wymaga tych samych zmiennych. Kontrole uruchamia `npm test`.

**Supabase i hosting:** lokalne testy nadal wymagają lokalnego Supabase. Przygotowano osobny tryb budowania `preview`, który wymaga adresu projektu `https://…supabase.co`, publicznego klucza oraz ścieżki podglądu; nie służy on do uruchomienia serwera deweloperskiego. Wymaga oddzielnego projektu podglądowego i fikcyjnych danych. Nie zweryfikowano ustawień zdalnego projektu Supabase ani panelu hostingu.

Ręczny workflow `.github/workflows/sprawdz-podglad.yml` uruchamia testy i buduje artefakt, ale **nie publikuje strony**. Wymaga zmiennych repozytorium `SUPABASE_PREVIEW_URL` i `SUPABASE_PREVIEW_PUBLIC_KEY`, zawierających wyłącznie adres oraz klucz publiczny odrębnego projektu testowego. Ścieżkę zasobów wyprowadza z nazwy repozytorium. Kluczy uprzywilejowanych, danych kont i haseł nie wolno umieszczać w tych zmiennych ani w artefakcie.

Przed publikacją działającej aplikacji trzeba przygotować docelowy projekt i migracje, reguły dostępu oraz adresy powrotne uwierzytelniania. Wysyłka zaproszeń e-mail wymaga ponadto poczty i osobnego punktu serwerowego dla `/api/zaproszenie`: GitHub Pages udostępnia wyłącznie pliki statyczne. Bez tego punktu można tworzyć linki zaproszeń, a wysyłka e-mail jest niedostępna. Należy też zweryfikować warunki usług i przeprowadzić testy w środowisku docelowym. Szczegóły poczty opisano poniżej.

Workflow `Publikuj podgląd` uruchamia się ręcznie w GitHub Actions po ustawieniu GitHub Pages na źródło GitHub Actions oraz zmiennych repozytorium `SUPABASE_PREVIEW_URL` i `SUPABASE_PREVIEW_PUBLIC_KEY`. Ten ostatni musi być wyłącznie kluczem publicznym. Przed uruchomieniem należy też skonfigurować adres witryny i adresy przekierowania w testowym projekcie Supabase. Wynikowy podgląd jest publicznie dostępny; należy używać wyłącznie fikcyjnych danych do czasu rozstrzygnięcia Q4 i sprawdzenia warunków usług. Workflow i pełna ścieżka uwierzytelniania nie zostały jeszcze sprawdzone w GitHub Actions.

## Co sprawdzono, a czego nie

- 29.11.2026: `npm test` przeszedł 13/13 po ponowieniu z dostępem do localhost. W ograniczonym środowisku trzy testy wcześniej zakończyły się błędem połączenia `EACCES`.
- Według `docs/plan.md` sprawdzono lokalnie m.in. izolację kont i odebranie dostępu, historię, wybrane przypadki awarii oraz główną ścieżkę na fikcyjnych danych. Zakres i ograniczenia prób opisano w planie; nie są to nowe testy wykonane przy pisaniu README.
- W tej sesji nie sprawdzono pełnej ścieżki w przeglądarce, zdalnego Supabase ani hostingu. Plan wskazuje też otwarte testy dostępności, urządzeń, logowania Google i docelowej poczty.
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

Integracyjny test konta wymaga uruchomionego lokalnego Supabase, ustawień opisanych poniżej oraz jego lokalnego klucza publicznego. Po ustawieniu zmiennych uruchom `node --test test/integracja-auth.cjs`. Test tworzy fikcyjne konto w lokalnej bazie i pozostawia je tam. Logowanie Google wymaga osobnej konfiguracji testowego dostawcy OAuth; nie zostało sprawdzone w tej sesji.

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

Proces otrzymuje ustawienia z otoczenia, nie odczytuje plików `.env`. Wymagane są nazwy `F05_APP_ORIGIN` (dokładny adres HTTPS aplikacji bez ścieżki), `F05_SUPABASE_URL` (adres HTTPS usługi), `F05_SUPABASE_PUBLIC_KEY` (wyłącznie klucz publiczny), `F05_SMTP_HOST`, `F05_SMTP_PORT`, `F05_SMTP_SECURITY` (`tls` albo `starttls`), `F05_SMTP_USER`, `F05_SMTP_PASSWORD` i `F05_SMTP_FROM`. Opcjonalny `F05_APP_PATH` określa ścieżkę aplikacji, np. `/nazwa-repozytorium/`, a `F05_SERWER_PORT` wybiera port lokalny procesu. Podgląd otrzymuje publiczny adres zaufanego serwera HTTPS przez `PUBLIC_INVITE_API_URL` (w workflow: zmienna `PREVIEW_INVITE_API_URL`); serwer dopuszcza wyłącznie skonfigurowane źródło aplikacji. Klucze uprzywilejowane i hasło SMTP nie mogą trafić do przeglądarki, repozytorium ani logów. Docelowego dostawcy i faktycznego dostarczenia wiadomości jeszcze nie testowano.

Przygotowano też `supabase/functions/wyslij-zaproszenie` dla środowiska Edge. Funkcja wymaga tych samych ustawień `F05_*`, które właścicielka wprowadza samodzielnie jako sekrety funkcji, oraz publicznego adresu funkcji w `PREVIEW_INVITE_API_URL`. Funkcje Edge nie obsługują połączeń wychodzących SMTP na portach 25 i 587; dla Gmaila przygotowano wariant TLS na porcie 465. Funkcja, połączenie z rzeczywistym SMTP i odbiór wiadomości nie zostały jeszcze sprawdzone w zdalnym projekcie. Próby należy wykonać na odizolowanych danych testowych przed udostępnieniem wysyłki użytkownikom.
