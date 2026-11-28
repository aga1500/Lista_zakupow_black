---
title: "Faza C F06: ponowienie wczytania otwiera tę samą kopię"
author: Aga1500
date: 2026-11-28
branch: main
id: l-5b995894
scope: repo
status: active
replaces: l-48598106
src: agent
touches:
  - app/historia.tsx
  - docs/plan.md
  - test/integracja-historia.cjs
---

## Decided
`wczytaj_historie` wiąże identyfikator próby z autorem, historią i kopią, aby ponowione żądanie zwróciło tę samą listę.

## Tried and ruled out
Sam komunikat o możliwej kopii nie zapobiegał utworzeniu kolejnej przy ponowieniu.

## Watch out
Ponowienie wymaga zachowanego identyfikatora w sesji przeglądarki i aktualnego dostępu do historii; starszy klient wymaga aktualizacji wraz z migracją.
