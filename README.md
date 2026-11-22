# Moje zakupy — fundament

Obecnie repozytorium zawiera prototyp i fikcyjne dane testowe. Nie ma jeszcze aplikacji z logowaniem, bazą ani wdrożenia. Nie używaj prototypu do przechowywania prawdziwych danych.

## Dokumentacja

Wnioski z pracy z agentem: `.trail/learnings/` (Trail-code).

## Kontrole lokalne

Zainstaluj Node.js z obsługą wbudowanego modułu `node:test` oraz Git. W katalogu projektu uruchom:

```sh
node --test test/*.test.cjs
```

Kontrole nie korzystają z sieci, usługi zewnętrznej ani danych produkcyjnych. Dane A, B i C w `test/fixtures/fundament.json` są wyłącznie fikcyjne; nie są kontami logowania.

## Środowiska i konfiguracja

Właściciel organizuje osobne środowiska testowe i produkcyjne, z oddzielnymi usługami, danymi i danymi dostępowymi. Agent pracuje wyłącznie w środowisku testowym na fikcyjnych danych. Właściciel sam ustawia sekrety w docelowym środowisku; nie przekazuje ich agentowi ani nie umieszcza w repozytorium. Lokalne pliki `.env` i ich warianty są ignorowane przez Git. `.env.example` zawiera wyłącznie nazwy wymaganych ustawień, bez wartości.

Walidator `src/konfiguracja.cjs` przyjmuje wyłącznie środowisko `test` oraz lokalny adres usługi; nie odczytuje plików `.env` i nie jest jeszcze podłączony do aplikacji, która nie została zbudowana. Supabase CLI zainstalowano lokalnie w projekcie. Po zmianie ustawienia Docker Desktop sprawdzono przez `docker ps`, że porty testowego stosu są publikowane na localhost. Samo wskazanie localhost w konfiguracji klienta nie ogranicza publikacji portów przez Docker. Przed użyciem prawdziwych danych właściciel musi sprawdzić procedurę usunięcia konta, warunki usług oraz region danych.
