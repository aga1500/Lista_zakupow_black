# F00 · Fundament
**Status:** do zrobienia · **Priorytet:** MVP-1 · **Złożoność:** wysoka → Wysoki, ponieważ wprowadza środowiska i ochronę danych. **Zależy od:** — · **Źródło:** wymagania bezpieczeństwa i DEC-1.

## Do przeczytania
`AGENTS.md`; specyfikacja sekcje 7, 8, 12, 13; plan Fazy A.

## Cel i zachowanie
Przygotować odizolowane środowisko budowy, testów i zasady bezpiecznej konfiguracji. Dane startowe obejmują fikcyjne konta A, B i C, wspólną listę A i B, osobną listę C oraz przykładowe kategorie i produkty. Nie tworzyć produkcyjnych kont ani nie pobierać prawdziwych danych.

## Kryteria akceptacji
- F00-KA1 [test]: dane testowe pozwalają odróżnić listę A/B od listy C, bez rzeczywistych danych.
- F00-KA2 [test]: repozytorium ignoruje `.env` i jego warianty poza `.env.example`; przykład nie zawiera wartości sekretów.
- F00-KA3 [ręcznie]: instrukcja wskazuje osobne środowiska i sposób konfiguracji przez właściciela bez przekazywania agentowi sekretów.
- F00-KA4 [test]: dostępne kontrole projektu uruchamiają się w środowisku testowym i nie wymagają produkcji.

## Błędy i ochrona danych
Jeśli konfiguracji brakuje, uruchomienie wskazuje brak nazwy ustawienia bez wypisywania wartości; nie przełącza się na produkcję. Obowiązuje sekcja 7 i N5. Nie zapisuj treści sekretów w logach.

## Poza zakresem / ręcznie
Bez publikacji i kont prawdziwych osób. Sprawdź dokumentację konfiguracji, ignorowane pliki i uruchom kontrole na danych fikcyjnych.
