# Plan — stan przygotowania

## Faza A

Plan techniczny nie jest jeszcze gotowy. Specyfikacja wymaga najpierw decyzji właściciela w sprawie Q1–Q5, akceptacji wyniku oraz zorganizowania osobnego środowiska testowego. Wybór technologii, migracje, reguły dostępu, odzyskiwanie po błędzie i pełny plan testów pozostają do opracowania; nie przyjęto odpowiedzi na pytania otwarte.

## F00 — przygotowanie częściowe

- Dodano fikcyjne dane A/B i C oraz lokalne kontrole bez połączenia z produkcją.
- Dodano reguły ignorowania `.env` i jego wariantów, z wyjątkiem pozbawionego wartości `.env.example`.
- Instrukcja rozdzielenia środowisk i konfiguracji przez właściciela znajduje się w `README.md`.
- Kontrole: `node --test test/fundament.test.cjs`. Sprawdzają dane przykładowe i reguły Git; nie sprawdzają rzeczywistej autoryzacji ani izolacji usług.
- F00 pozostaje nieukończone: brak zaakceptowanego planu technicznego, zorganizowanego środowiska testowego, docelowej konfiguracji i kontroli jej braku. N1–N4 nie są jeszcze możliwe do weryfikacji bez aplikacji i mechanizmu zapisu; N5 wymaga dalszej kontroli przy każdej zmianie.
