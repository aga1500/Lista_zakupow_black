---
title: "Faza C F05: właściwa baza w teście usuwania konta"
author: Aga1500
date: 2026-11-28
branch: main
id: l-8f69ad30
scope: repo
status: active
replaces: l-ae957132
src: agent
touches:
  - test/integracja-usuwanie-konta.cjs
---

## Decided
`test/integracja-usuwanie-konta.cjs` wybiera kontener bazy z jawnej listy lokalnych stosów oraz sprawdza porty i sieć API oraz bazy przed utworzeniem danych, aby kontrola SQL dotyczyła właściwego środowiska.
## Tried and ruled out
Pierwotny stos ma nazwę sieci inną niż automatycznie tworzona przez Supabase, więc nie można wyprowadzać wszystkich nazw sieci z identyfikatora projektu.
## Watch out
Nowy stos wymaga jawnego dodania do listy i zweryfikowania jego portów oraz sieci; test usuwa wyłącznie utworzone fikcyjne konto.
