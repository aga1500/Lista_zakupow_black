# Kopia projektu Supabase Free — instrukcja dla właścicielki

Stan: przygotowanie; nie wykonano eksportu z projektu zdalnego ani pełnej próby odtworzenia. Plan Free na ekranie projektu nie zawiera automatycznych kopii. Pliki z eksportem mogą zawierać dane osobowe i zawartość list: przechowuj je poza repozytorium, w zaszyfrowanym i ograniczonym dostępem miejscu, oraz nie przekazuj ich agentowi.

## Co obejmuje ta instrukcja

Poniższe dwa eksporty dotyczą struktury oraz danych bazy. Supabase opisuje je jako oddzielne operacje. Domyślny eksport struktury pomija zarządzane schematy; nie zakładaj, że zachowano konta Auth, hasła, ustawienia usług, sekrety, historię migracji, pliki Storage czy konfigurację funkcji Edge. W tej aplikacji listy i profile odwołują się do kont `auth.users`, więc możliwość ich wspólnego odzyskania trzeba zweryfikować osobno. Migracja w repozytorium tworzy też wyzwalacz w schemacie Auth.

Te pliki **nie są jeszcze sprawdzoną pełną kopią aplikacji**. Nie usuwaj istniejącego projektu i nie nadpisuj jego bazy przy próbie odtwarzania.

## Przygotowanie

1. Na komputerze uruchom Docker Desktop i otwórz PowerShell w katalogu projektu. W projekcie jest już Supabase CLI uruchamiany przez `npx`.
2. Na pulpicie utwórz folder o nazwie `Kopia-Moje-Zakupy`. Jest poza repozytorium Git. Sprawdź, czy tylko Ty masz do niego dostęp; po eksporcie zabezpiecz kopię szyfrowaniem i zachowaj dodatkową zaszyfrowaną kopię w innym miejscu.
3. Upewnij się, że CLI jest połączone z właściwym projektem testowym. W razie wątpliwości nie uruchamiaj eksportu. Polecenia `--remote` używają połączonego projektu i pokazują cel `Target`; nie proszą o osobne potwierdzenie. Nie wpisuj haseł ani adresów połączenia do polecenia i nie przesyłaj ich w rozmowie.

## Dwa eksporty — wykonuje właścicielka

Uruchom kolejno, czekając na koniec każdego polecenia:

```powershell
npx supabase db dump --remote -f "$env:USERPROFILE\Desktop\Kopia-Moje-Zakupy\struktura.sql"
```

```powershell
npx supabase db dump --remote --data-only -f "$env:USERPROFILE\Desktop\Kopia-Moje-Zakupy\dane.sql"
```

Jeśli pojawi się prośba o hasło, wpisz je tylko w bezpiecznym oknie narzędzia; nie przesyłaj go w rozmowie. Sprawdź, czy oba polecenia zakończyły się bez błędu i czy oba pliki istnieją. Nie otwieraj ich na udostępnianym ekranie ani nie dodawaj do Git. Jeśli pojawi się błąd, przekaż wyłącznie jego treść po usunięciu adresów, nazw użytkowników, haseł i innych danych.

## Próba odtworzenia — jeszcze do przygotowania

12.12.2026 w odizolowanym kontenerze bez sieci zastosowano migracje i utworzono fikcyjne konto z listą. Eksport `pg_dump` jednej tabeli list nie dał się wczytać do uproszczonej pustej bazy bez identyfikatora właściciela; po dodaniu tego identyfikatora wczytano jedną listę. To próba zależności klucza obcego, nie test Supabase CLI, logowania, pozostałych tabel ani pełnego odtwarzania kont. Kontener zatrzymano.

W dalszej próbie użyto dwóch kontenerów bez sieci, migracji projektu oraz fikcyjnych kont, listy, uczestnika i produktu. Osobno wyeksportowano dane `auth.users` i schematu `public` narzędziem `pg_dump`. Wczytanie danych `public` bez dodatkowych ustawień zatrzymał wyzwalacz sprawdzający dostęp. Po opróżnieniu wyłącznie fikcyjnej bazy docelowej dane wczytano w transakcji z wyłączonymi wyzwalaczami w sesji; późniejsze zapytania z rolą `authenticated` pokazały listę i produkt właścicielowi i uczestnikowi, a nie obcemu identyfikatorowi. Kontenery zatrzymano, a tymczasowe pliki fikcyjne usunięto.

W kolejnej próbie rozszerzono fikcyjną listę o wpis historii i oznaczenie koszyka właściciela, ponowiono eksport danych `public` i odtworzono je w ten sam sposób. Właściciel widział jeden wpis historii i swoje oznaczenie koszyka, uczestnik widział historię bez cudzego oznaczenia, a obcy identyfikator nie widział żadnego z tych danych. Próba dotyczyła odczytu przez polityki bazy, bez logowania przez usługę Auth; kontenery zatrzymano i tymczasowy plik usunięto.

Te próby nie sprawdzają działania Supabase CLI, faktycznego eksportu Auth w projekcie Free, logowania, haseł, pełnej integralności tabel, funkcji Edge ani ustawień usług. Wyłączone wyzwalacze omijają także kontrole integralności podczas importu; zatem nie jest to gotowa instrukcja produkcyjna i wymaga osobnego sprawdzenia danych. Pełne odtworzenie i odzyskiwanie kont pozostają otwarte.

Próbę wykonujemy wyłącznie na osobnym pustym projekcie lub odizolowanym lokalnym stosie z fikcyjnymi kontami i danymi. Trzeba ustalić kolejność odtworzenia Auth i identyfikatorów kont, struktury, danych oraz zmian w zarządzanych schematach; przedtem nie traktujemy kopii jako odzyskiwalnej. Następnie należy sprawdzić uprawnienia, RLS, logowanie, dostęp do list i odebranie dostępu. Docelowy projekt może nadać domyślne uprawnienia inne niż źródłowy, dlatego wymagany jest osobny przegląd. Ustawienia Auth, SMTP, Edge Functions, sekrety oraz ewentualne pliki Storage wymagają osobnego odtworzenia i sprawdzenia.

Źródła: [kopie Supabase](https://supabase.com/docs/guides/platform/backups), [eksport i odtwarzanie CLI](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore), [opis polecenia db dump](https://supabase.com/docs/reference/cli/global-flags).
