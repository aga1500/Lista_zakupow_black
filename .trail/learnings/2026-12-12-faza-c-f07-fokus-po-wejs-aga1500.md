---
title: "Faza C F07: fokus po wejściu i odrzuceniu zmiany"
author: Aga1500
date: 2026-12-12
branch: main
id: l-494c4efd
scope: repo
status: active
src: agent
touches:
  - app/kolejnosc.tsx
  - docs/plan.md
---

## Decided
W `app/kolejnosc.tsx` fokus trafia do nagłówka po wejściu do widoku oraz po wybraniu „Odrzuć i odśwież”, aby zachować punkt orientacji klawiatury.

## Tried and ruled out
Bez tego fokus wracał na początek strony po usunięciu przycisku konfliktu.

## Watch out
Sprawdzono klawiaturę i drzewo dostępności; czytnik ekranu wymaga osobnej próby.
