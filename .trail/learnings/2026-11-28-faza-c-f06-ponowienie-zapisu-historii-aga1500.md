---
title: "Faza C F06: ponowienie zapisu historii nie tworzy kolejnej kopii"
author: Aga1500
date: 2026-11-28
branch: main
id: l-f5b87771
scope: repo
status: active
src: agent
touches:
  - app/historia.tsx
  - docs/plan.md
  - test/integracja-historia.cjs
  - test/integracja-kolejnosc.cjs
  - test/integracja-usuwanie-konta.cjs
---

## Decided
`zapisz_kopie_historii` wiąże próbę z autorem, listą i kopią, aby ponowione żądanie zwróciło wcześniejszy wynik.

## Tried and ruled out
Samo odświeżenie historii nie zapobiegało dodatkowej kopii po ponowieniu zapisu.

## Watch out
Przy limicie potwierdzenie nadal dotyczy aktualnej najstarszej kopii; jeśli poprzednio zapisana kopia została zastąpiona, operacja zwraca osobny stan.
