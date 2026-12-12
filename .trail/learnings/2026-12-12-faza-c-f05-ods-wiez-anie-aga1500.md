---
title: "Faza C F05: odświeżanie wspólnej listy"
author: Aga1500
date: 2026-12-12
branch: main
id: l-ad479850
scope: repo
status: active
src: agent
touches:
  - app/lista.tsx
  - docs/plan.md
  - docs/specyfikacja.md
---

## Decided
W `app/lista.tsx` widoki produktów i listy pobierają zmiany w tle oraz po powrocie do karty, aby nie wymagać ręcznego przeładowania. Aktualizacja czeka na zakończenie lokalnej edycji.

## Tried and ruled out
Pełne przeładowanie widoku powodowałoby utratę pozycji i mogłoby przerwać edycję.

## Watch out
Widok zakupów nie korzysta jeszcze z tego mechanizmu; synchronizacja na dwóch urządzeniach wymaga osobnego sprawdzenia.
