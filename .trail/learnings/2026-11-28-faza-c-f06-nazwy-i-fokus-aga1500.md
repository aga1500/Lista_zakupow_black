---
title: "Faza C F06: nazwy i fokus przy wczytywaniu historii"
author: Aga1500
date: 2026-11-28
branch: main
id: l-c32554b8
scope: repo
status: active
src: agent
touches:
  - app/historia.tsx
  - docs/plan.md
---

## Decided
W `app/historia.tsx` nazwa dostępności przycisku zawiera rodzaj i datę wpisu, aby rozróżnić historie. Po anulowaniu fokus wraca do wybranego przycisku, by zachować pozycję klawiatury.
## Tried and ruled out
Jednakowe nazwy „Wczytaj” nie rozróżniały wpisów w drzewie dostępności.
## Watch out
Próba objęła klawiaturę i drzewo dostępności, lecz nie czytnik ekranu.
