---
title: "F07: wersje chronią kolejność przed konfliktem"
author: User
date: 2026-11-22
branch: main
id: l-08fb1c1c
scope: repo
status: active
src: agent
touches:
  - README.md
  - docs/funkcje/F00-fundament.md
  - docs/funkcje/F01-konto.md
  - docs/funkcje/F02-lista-domyslna.md
  - docs/funkcje/F03-produkty.md
  - docs/funkcje/F04-zakupy.md
  - docs/funkcje/F05-udostepnianie.md
  - docs/funkcje/F06-historia.md
  - docs/funkcje/F07-kolejnosc.md
  - docs/plan.md
---

## Decided

Kolejność kategorii ma wersję listy, a kolejność produktów — wersję kategorii, aby zmiany w dwóch sesjach nie nadpisywały się po cichu.

## Watch out

Dodanie lub usunięcie elementu unieważnia odpowiednią wersję; jeśli zestaw elementów się zmienił, `ustaw_kolejnosc_kategorii` i `ustaw_kolejnosc_produktow` wymagają odświeżenia przed ponowieniem ruchu.
