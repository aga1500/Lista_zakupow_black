---
title: "Faza C F00: testy na nowym stosie migracji"
author: Aga1500
date: 2026-12-12
branch: main
id: l-bf6d9baf
scope: repo
status: active
src: agent
touches:
  - docs/plan.md
---

## Decided
Przy odtwarzaniu bazy użyto oddzielnego stosu na localhost i porównano sumy wszystkich migracji z repozytorium, aby próba nie dotyczyła bazy telefonu.

## Tried and ruled out
Test osobistych koszyków ma na stałe wskazany port innego stosu, więc jego niezmieniona wersja odmówiła uruchomienia na nowej bazie.

## Watch out
Przed dostosowaniem kopii testu trzeba sprawdzić nazwę kontenerów, porty i sieć; kopia testu usuwania konta zachowała tę weryfikację.
