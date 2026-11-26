# Moje zakupy — fundament

Repozytorium zawiera prototyp oraz aplikację z funkcjami F00–F07 przygotowanymi do lokalnych testów na fikcyjnych danych. Weryfikacja całego MVP i integracji usług docelowych nie jest zakończona; aplikacja nie jest wdrożona. Nie używaj jej ani prototypu do przechowywania prawdziwych danych.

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

Proces otrzymuje ustawienia z otoczenia, nie odczytuje plików `.env`. Wymagane są nazwy `F05_APP_ORIGIN` (dokładny adres HTTPS aplikacji bez ścieżki), `F05_SUPABASE_URL` (adres HTTPS usługi), `F05_SUPABASE_PUBLIC_KEY` (wyłącznie klucz publiczny), `F05_SMTP_HOST`, `F05_SMTP_PORT`, `F05_SMTP_SECURITY` (`tls` albo `starttls`), `F05_SMTP_USER`, `F05_SMTP_PASSWORD` i `F05_SMTP_FROM`. Opcjonalny `F05_SERWER_PORT` wybiera port lokalny procesu. Klucze uprzywilejowane i hasło SMTP nie mogą trafić do przeglądarki, repozytorium ani logów. Docelowego dostawcy i faktycznego dostarczenia wiadomości jeszcze nie testowano.
