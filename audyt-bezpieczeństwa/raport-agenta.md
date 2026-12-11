# Prompt skanujący P2

```text
Przeprowadź audyt bezpieczeństwa tego projektu według listy poniżej.
Najpierw raport — bez żadnych zmian w kodzie, w plikach i w bazie.
Nie wykonuj poleceń nadających uprawnienia (GRANT) ani poleceń SQL,
które cokolwiek zmieniają.
Sprawdź:
1. Czy klucz tajny (sb_secret_…) występuje w kodzie strony albo
   w zmiennej z prefiksem VITE_ lub NEXT_PUBLIC_.
2. Czy każda tabela z danymi użytkowników ma włączone RLS.
3. Czy niezalogowana osoba może odczytać albo zmienić dane.
4. Czy zalogowany użytkownik może odczytać albo zmienić cudze rekordy.
5. Jak są ustawione rejestracja publiczna i logowanie anonimowe
   (jeśli możesz to sprawdzić).
6. Czy w plikach z danymi startowymi są wyłącznie dane syntetyczne.
7. Czy któraś reguła RLS ma warunek true albo przepuszcza każdego
   zalogowanego.
8. Czy w repozytorium, także w historii commitów, są sekrety.
9. Jakie uprawnienia nadają pliki SQL w repozytorium i komu.
10. Czy w schemacie public są widoki albo funkcje omijające RLS.
11. Czy aplikacja przechowuje pliki w Storage i czy zasobniki są publiczne.
12. Czy rejestracja wymaga potwierdzenia e-maila.
Przy każdym znalezisku podaj: plik i linię (albo tabelę i regułę),
na czym polega ryzyko i z jakiej roli sprawdzałeś: edytor SQL lub
połączenie bezpośrednie, klucz tajny, serwer MCP czy wyłącznie
klucz publikowalny.
Na końcu wypisz osobno, czego nie byłeś w stanie sprawdzić i dlaczego.
Jeśli chcesz wykonać zapytanie do bazy z samym kluczem publikowalnym,
pokaż mi pełne polecenie i poczekaj na moją zgodę.
```

Dodatkowe ograniczenie przekazane agentowi: zakaz odczytu plików `.env` i danych prywatnych zgodnie z AGENTS.md. Agent otrzymał także polecenie zachowania repozytorium i bazy bez zmian.

# Raport agenta — 29.11.2026

Zakres: odczyt repozytorium i statyczna analiza migracji, konfiguracji oraz wybranych fragmentów historii Git. Rola przy wszystkich punktach: **lokalny czytelnik repozytorium**, bez połączenia z bazą, klucza publikowalnego, klucza tajnego ani serwera MCP. Nie zmieniałem plików ani bazy i nie wykonywałem poleceń SQL ani nadających uprawnienia.

1. **Klucz tajny w kodzie klienta — brak potwierdzonego wycieku.** `app/main.tsx:9` korzysta z podstawianego klucza publicznego. `src/konfiguracja.cjs:21–28` wymaga formatu klucza publikowalnego lub JWT o roli `anon`; `src/serwer-smtp.mjs:24–29` stosuje podobną kontrolę. W `test/konfiguracja.test.cjs:18` i `test/serwer-smtp.test.cjs:18` występuje jawnie fikcyjny ciąg `sb_secret_fikcyjny`, użyty do sprawdzenia odrzucenia nieprawidłowej konfiguracji. Ryzyko: rzeczywisty klucz uprzywilejowany w przeglądarce pozwoliłby ominąć zabezpieczenia bazy; wynik statyczny nie sprawdza konfiguracji wdrożenia.

2. **RLS w migracjach — znaleziono włączenie dla 13 tabel aplikacji.** `supabase/migrations/20261122000100_f02_listy.sql:24–27`, `20261122000500_f05_udostepnianie.sql:20–22`, `20261122000800_f06_historia.sql:18–19` oraz migracje `20261126001400`, `20261128001500`, `20261128001600`, `20261128001700`, każda w linii 7. Ryzyko: brak RLS na wdrożonej tabeli mógłby ujawnić dane przy nieodpowiednich uprawnieniach. Nie sprawdzono rzeczywistego schematu bazy ani tabel utworzonych poza migracjami.

3. **Dostęp niezalogowanych — brak potwierdzenia wykonawczego.** Migracje cofają uprawnienia `anon` do tabel, np. `20261122000100_f02_listy.sql:28` i `20261122000500_f05_udostepnianie.sql:23`, i do wskazanych funkcji, np. `20261122000500_f05_udostepnianie.sql:120`. Ryzyko: odczyt lub modyfikacja list bez logowania. Nie sprawdzono faktycznych uprawnień, odpowiedzi API ani wszystkich potencjalnych ścieżek.

4. **Dostęp do cudzych rekordów — statycznie zaprojektowano ograniczenie do właściciela lub uczestnika.** `20261122000500_f05_udostepnianie.sql:29–36,39–49` oraz `20261122000700_f05_odczyt_wlasnej_listy.sql:2` używają `auth.uid()` lub `ma_dostep_lista`; `20261122000800_f06_historia.sql:22` ogranicza historię przez dostęp do listy. Ryzyko: ujawnienie lub zmiana cudzych list w razie błędnej polityki, funkcji lub konfiguracji. Nie wykonano próby A/B ani analizy wszystkich funkcji i ich interakcji.

5. **Rejestracja i logowanie anonimowe — ustawienia lokalne.** `supabase/config.toml:181,183`: rejestracja włączona, logowanie anonimowe wyłączone. `app/main.tsx:49` wywołuje rejestrację. Ryzyko: nieoczekiwana możliwość zakładania kont lub anonimowego dostępu. Stan wdrożonej usługi nieznany.

6. **Dane startowe — częściowa kontrola.** `test/fixtures/fundament.json:2` zawiera oznaczenia kont A, B, C; `README.md:17` opisuje je jako fikcyjne. Ryzyko: przypadkowe umieszczenie danych osobowych w repozytorium. Nie ustalono wyczerpująco pochodzenia wszystkich możliwych danych startowych i historycznych.

7. **Zbyt szerokie reguły RLS — brak wykrytego dosłownego `using (true)` lub `with check (true)` w migracjach.** Przykłady warunków: `20261122000500_f05_udostepnianie.sql:39–49`, `20261122000800_f06_historia.sql:22`. Ryzyko: każdy zalogowany mógłby zobaczyć cudze dane. Brak dosłownego `true` nie dowodzi poprawności funkcji pomocniczych ani aktualnego stanu bazy.

8. **Sekrety w repozytorium i historii — kontrola ograniczona.** W historii wskazanych katalogów wyszukiwanie kilku charakterystycznych wzorców wskazało commit `043ea11` i pliki testowe; aktualne wystąpienia `sb_secret_fikcyjny` są opisanymi wyżej atrapami. Ryzyko: ujawniony aktywny sekret może pozwolić na dostęp do usługi. Nie przeszukano pełnej historii wszystkimi metodami ani wszystkich typów sekretów; celowo nie odczytywano plików `.env` i danych prywatnych. Brak wyników nie potwierdza braku sekretów.

9. **Uprawnienia SQL — migracje nadają wybrane uprawnienia `authenticated`.** Przykładowo `20261122000100_f02_listy.sql:28–29` nadaje operacje tabelowe zalogowanym, następnie migracje ograniczają część zapisów, np. `20261122000200_f03_produkty.sql:12` i `20261122000900_f07_kolejnosc.sql:31`. Funkcje RPC otrzymują `execute`, np. `20261122000500_f05_udostepnianie.sql:120–121`; dostęp do funkcji wewnętrznych jest odbierany także `authenticated`, np. `20261122000800_f06_historia.sql:51`. Ryzyko: zbyt szerokie uprawnienie lub pominięty `revoke` otworzy ścieżkę do danych. To opis plików, nie efektywnych uprawnień wdrożenia.

10. **Funkcje omijające RLS — występują funkcje `SECURITY DEFINER`.** Przykłady: `20261122000500_f05_udostepnianie.sql:29`, `20261122000800_f06_historia.sql:26`, `20261128001800_f05_blokada_odebrania_dostepu.sql:4`. Funkcje te mogą wykonywać się z uprawnieniami właściciela i wymagają kontroli autoryzacji wewnątrz; sama ich obecność nie jest dowodem luki. W przeszukanych migracjach nie znalazłem deklaracji widoku. Ryzyko: błędna kontrola w funkcji może ujawnić albo zmienić cudze dane. Nie przeprowadzono pełnego przeglądu każdej funkcji ani katalogu rzeczywistej bazy.

11. **Storage — nie potwierdzono korzystania z zasobników przez kod aplikacji.** `supabase/config.toml:120–127` zawiera lokalną sekcję Storage i zakomentowany przykład zasobnika; wyszukiwanie `storage.` w `app`, `src` i `supabase` nie wykazało wywołań aplikacji. Ryzyko: publiczny zasobnik mógłby ujawnić pliki. Nie sprawdzono zasobników w działającej usłudze.

12. **Potwierdzenie e-maila — wyłączone w lokalnej konfiguracji.** `supabase/config.toml:232` ustawia `enable_confirmations = false` dla e-maila; konfiguracja testowa również ma je wyłączone (`test/sql/supabase-config.toml:25`). Ryzyko: lokalnie można uzyskać konto bez potwierdzenia posiadania adresu. Nie ustalono, czy jest to niezgodne z przyjętymi wymaganiami środowiska testowego, ani jak skonfigurowano produkcję.

**Czego nie sprawdziłem:** działającej bazy, rzeczywistych polityk i uprawnień, ustawień produkcji, odpowiedzi HTTP, prób niezalogowanego oraz między kontami A/B, wszystkich funkcji `SECURITY DEFINER`, wszystkich potencjalnych rodzajów sekretów i pełnej historii wszystkich plików. Powody: zakres wyłącznie odczytowy, brak dostępu i zakaz odczytu konfiguracji prywatnej; zapytania z kluczem publikowalnym wymagałyby uprzedniej zgody. Nie wykonałem takiego zapytania.
