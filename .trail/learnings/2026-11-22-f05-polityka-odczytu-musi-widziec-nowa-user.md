---
title: "F05: polityka odczytu musi widzieć nową listę"
author: User
date: 2026-11-22
branch: main
id: l-f3d8577a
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
  - docs/plan.md
  - docs/specyfikacja.md
---

## Decided

Polityka `odczyt_listy` sprawdza właściciela bezpośrednio w nowym wierszu, aby tworzenie listy z `INSERT … RETURNING` działało również po dodaniu kontroli członkostwa.

## Tried and ruled out

Sama zmiana funkcji `ma_dostep_lista` na `volatile` nie usunęła błędu uprawnień podczas tworzenia listy.
