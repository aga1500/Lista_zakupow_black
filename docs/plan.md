# Plan — stan przygotowania

## Faza A

Właścicielka zaakceptowała zapisane decyzje Q1–Q5 i proponowany plan 22.11.2026; osobne środowisko testowe nie zostało jeszcze zorganizowane. Decyzja DEC-16 zmienia działanie opisane w karcie F06, którą trzeba uzgodnić ze specyfikacją przed implementacją tej funkcji.

### Proponowane technologie i środowiska

- Aplikacja webowa w TypeScript z React i Vite; Node.js do budowy i testów. Prototyp HTML pozostaje osobnym wzorem wizualnym.
- Supabase: PostgreSQL z politykami dostępu RLS i Supabase Auth do logowania e-mail/hasło oraz Google. Weryfikacja dostawcy, regionu, kosztów i warunków przed prawdziwymi danymi należy do właścicielki. Dokumentacja: https://supabase.com/docs/guides/auth oraz https://supabase.com/docs/guides/database/postgres/row-level-security.
- Lokalny stos Supabase w kontenerach dla fikcyjnych danych i testów integracyjnych; osobny projekt testowy tylko jeśli potrzebny, całkowicie oddzielony od przyszłej produkcji. Lokalny stos wymaga środowiska kontenerowego i nie jest jeszcze uruchomiony: https://supabase.com/docs/guides/local-development.
- Konfiguracja jawnie wskazuje środowisko; jej brak przerywa start i podaje wyłącznie nazwy brakujących ustawień. Żadnych wartości sekretów w przykładzie, logach ani teście; brak automatycznego przełączenia na produkcję. Klucze uprzywilejowane nigdy nie trafiają do przeglądarki.

### Kolejność

1. F00: odizolowany lokalny stos, konfiguracja i jej walidacja, fikcyjne dane, uruchamialne kontrole.
2. F01–F03: konto, lista domyślna, kategorie i produkty; następnie F04 zakupy, F05 dostęp, F06 historia, F07 kolejność. Wdrażanie pojedynczymi kartami zgodnie z zależnościami; przed F06 uzgodnić kartę z DEC-16.
3. Faza C: pełne testy integracyjne, dostępności i ścieżek użytkownika, następnie testy z ludźmi i osobna decyzja o publikacji.

### Dane, migracje i uprawnienia

- Model obejmuje profile, listy, członkostwa i role, zaproszenia, kategorie, produkty oraz migawki historii. Domyślną listę przypisuje się do konta; prywatna kopia historii tworzy nową listę należącą do osoby wczytującej.
- Zmiany schematu i polityk RLS jako wersjonowane migracje SQL; kolejność od pustej bazy do aktualnej wersji sprawdzana lokalnie na fikcyjnych danych. Zmiany wdraża właściciel dopiero po przetestowaniu i przygotowaniu kopii oraz procedury odtworzenia; produkcja nie jest celem tej sesji.
- Dostęp do list, produktów i historii sprawdzany w bazie na podstawie aktualnego członkostwa, a nie wyłącznie danych w tokenie. Wyłącznie właściciel odbiera dostęp; polityki obejmują odczyt i wszystkie zapisy. Operacje wieloetapowe, w tym zakończenie zakupów i przekazanie własności, wykonuje autoryzowana transakcja serwerowa.
- Zaproszenia jednorazowe, możliwe do cofnięcia według DEC-11 i DEC-12; token traktowany jak sekret, bez zapisywania go w logach. Sposób dostarczenia i obsługę linku trzeba zaprojektować bez danych list w adresach.
- Konflikty zmian produktu wykrywać wersją rekordu i warunkowym zapisem; przy konflikcie zachować formularz i zapytać przed nadpisaniem. Zapis migawki, aktualizacja ostatniej listy i wyzerowanie stanu koszyka muszą zakończyć się razem albo nie wprowadzić zmian.

### Testy i odzyskiwanie

- Na danych A/B/C sprawdzić bezpośrednie odczyty i zapisy, brak dostępu C, odmowę odebrania dostępu przez uczestnika oraz natychmiastową odmowę B po odebraniu uprawnień (N1, N2).
- Sprawdzić niezmienność historii po utworzeniu i edycji prywatnej kopii (N3), błędy zapisu i zachowanie wpisów bez komunikatu sukcesu (N4), brak sekretów i prawdziwych danych (N5).
- Testować granice ilości, konflikt wersji, jednorazowość i cofnięcie zaproszenia, wybór domyślnej listy, nazwy historii i transakcyjność zakończenia zakupów. Sprawdzić działanie na telefonie, klawiaturą i czytnikiem ekranu.
- Niepowodzenie migracji lub operacji zatrzymuje proces; nie ponawiać destrukcyjnych działań automatycznie. Odzyskiwanie danych produkcyjnych wymaga sprawdzonej kopii i procedury dostawcy przed uruchomieniem produkcji.

## F00 — przygotowanie częściowe

- Dodano fikcyjne dane A/B i C oraz lokalne kontrole bez połączenia z produkcją.
- Dodano reguły ignorowania `.env` i jego wariantów, z wyjątkiem pozbawionego wartości `.env.example`.
- Instrukcja rozdzielenia środowisk i konfiguracji przez właściciela znajduje się w `README.md`.
- Kontrole: `node --test test/fundament.test.cjs`. Sprawdzają dane przykładowe i reguły Git; nie sprawdzają rzeczywistej autoryzacji ani izolacji usług.
- Weryfikacja 22.11.2026: obie kontrole lokalne przeszły; KA1 i KA2 sprawdzono automatycznie, a KA3 przez przegląd instrukcji. KA4 potwierdzono dla obecnych lokalnych kontroli, bez zewnętrznego środowiska testowego ani produkcji.
- Dodano walidator lokalnej konfiguracji testowej i kontrole brakujących ustawień oraz odrzucania adresów zdalnych; walidator nie jest jeszcze podłączony do aplikacji.
- 22.11.2026: Docker Desktop dostępny; zainstalowano w projekcie Supabase CLI 3.2.0 i utworzono konfigurację lokalną. Testowy stos uruchomił się, lecz publikował porty na wszystkich interfejsach; odrębna sieć z adresem localhost nie zmieniła tego zachowania. Stos zatrzymano. Przed ponownym uruchomieniem trzeba ograniczyć publikację portów w Docker Desktop i sprawdzić ją poleceniem `docker ps`.
- Po zmianie ustawienia Docker Desktop ponownie uruchomiono stos i sprawdzono `docker ps`: publikowane porty mają adresy `127.0.0.1` i `::1`, bez publikacji na wszystkich interfejsach.
- F00 pozostaje nieukończone: brak aplikacji i integracji walidatora z jej uruchomieniem. N1–N4 nie są jeszcze możliwe do weryfikacji bez aplikacji i mechanizmu zapisu; N5 wymaga dalszej kontroli przy każdej zmianie.

## Wnioski

Instalacja Trail-code dwukrotnie zakończyła się błędem weryfikacji certyfikatu npm (`UNABLE_TO_VERIFY_LEAF_SIGNATURE`). Do czasu rozwiązania problemu wnioski z pracy zapisujemy w tej sekcji.
