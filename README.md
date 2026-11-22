# Moje zakupy — fundament

Obecnie repozytorium zawiera prototyp i fikcyjne dane testowe. Nie ma jeszcze aplikacji z logowaniem, bazą ani wdrożenia. Nie używaj prototypu do przechowywania prawdziwych danych.

## Kontrole lokalne

Zainstaluj Node.js z obsługą wbudowanego modułu `node:test` oraz Git. W katalogu projektu uruchom:

```sh
node --test test/fundament.test.cjs
```

Kontrole nie korzystają z sieci, usługi zewnętrznej ani danych produkcyjnych. Dane A, B i C w `test/fixtures/fundament.json` są wyłącznie fikcyjne; nie są kontami logowania.

## Środowiska i konfiguracja

Właściciel organizuje osobne środowiska testowe i produkcyjne, z oddzielnymi usługami, danymi i danymi dostępowymi. Agent pracuje wyłącznie w środowisku testowym na fikcyjnych danych. Właściciel sam ustawia sekrety w docelowym środowisku; nie przekazuje ich agentowi ani nie umieszcza w repozytorium. Lokalne pliki `.env` i ich warianty są ignorowane przez Git. `.env.example` zawiera wyłącznie nazwy wymaganych ustawień, bez wartości; obecnie brak wybranej technologii i wymaganych ustawień.

Po wyborze technologii należy opisać wymagane nazwy ustawień oraz dodać kontrolę, która przy braku konfiguracji podaje tylko nazwę brakującego ustawienia, nie ujawnia wartości i nie przełącza się na produkcję. Przed użyciem prawdziwych danych właściciel musi rozstrzygnąć Q4 i sprawdzić warunki usług oraz region danych.
