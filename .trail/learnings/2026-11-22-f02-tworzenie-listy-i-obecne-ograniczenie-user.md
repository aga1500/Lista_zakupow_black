---
title: "F02: tworzenie listy i obecne ograniczenie dostępu"
author: User
date: 2026-11-22
branch: main
id: l-3226985c
scope: repo
status: active
src: agent
touches:
  - README.md
  - docs/funkcje/F00-fundament.md
  - docs/funkcje/F01-konto.md
  - docs/funkcje/F02-lista-domyslna.md
  - docs/funkcje/F06-historia.md
  - docs/plan.md
  - package-lock.json
  - package.json
  - src/konfiguracja.cjs
  - test/konfiguracja.test.cjs
---

## Decided

Funkcja `utworz_liste_domyslna` zapisuje listę, wybór domyślnej i jej zawartość w jednej transakcji, żeby błąd nie zostawiał częściowych danych.

## Watch out

Migracja F02 ogranicza dostęp i wybór listy domyślnej do właściciela; przy F05 trzeba rozszerzyć reguły o aktualne członkostwo i ponownie sprawdzić odebranie dostępu.
