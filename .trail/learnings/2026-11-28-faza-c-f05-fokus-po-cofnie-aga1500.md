---
title: "Faza C F05: fokus po cofnięciu zaproszenia"
author: Aga1500
date: 2026-11-28
branch: main
id: l-39f66d11
scope: repo
status: active
src: agent
touches:
  - app/udostepnianie.tsx
  - docs/plan.md
---

## Decided
W `app/udostepnianie.tsx` po udanym cofnięciu zaproszenia fokus przechodzi do nagłówka sekcji dostępu, aby umożliwić dalszą nawigację klawiaturą.

## Tried and ruled out
Pozostawienie fokusu na usuwanym przycisku powodowało powrót na początek strony.

## Watch out
Przeniesienie fokusu sprawdzono po udanym cofnięciu; zachowanie przy awarii i z czytnikiem ekranu wymaga dalszej weryfikacji.
