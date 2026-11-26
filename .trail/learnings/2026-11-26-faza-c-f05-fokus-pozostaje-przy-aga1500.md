---
title: "Faza C F05: fokus pozostaje przy wysyłce zaproszenia"
author: Aga1500
date: 2026-11-26
branch: main
id: l-bf6edf36
scope: repo
status: active
src: agent
touches:
  - app/udostepnianie.tsx
  - docs/plan.md
---

## Decided
W `app/udostepnianie.tsx` przycisk wysyłki pozostaje w kolejności klawiatury podczas żądania, aby nie tracił fokusu.

## Tried and ruled out
Wyłączenie przycisku przez `disabled` powodowało powrót fokusu na początek strony.

## Watch out
`aria-disabled` samo nie blokuje działania; formularz musi nadal odrzucać równoczesne próby.
