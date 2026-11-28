---
title: "Faza C F06: powtórzenie zakończenia nie czyści koszyka ponownie"
author: Aga1500
date: 2026-11-28
branch: main
id: l-f2d6d9ed
scope: repo
status: active
src: agent
touches:
  - app/zakupy.tsx
  - docs/plan.md
  - test/integracja-historia.cjs
---

## Decided
`zakoncz_zakupy` wiąże próbę z autorem, listą i zapisem historii, aby ponowione żądanie nie wykonało zakończenia drugi raz.

## Tried and ruled out
Jedno potwierdzenie przy zerwanej odpowiedzi spowodowało dwa zapisy ostatniej listy.

## Watch out
Jeśli późniejsze zakończenie zastąpiło poprzedni zapis, operacja zwraca osobny stan; aplikację i migrację trzeba aktualizować razem.
