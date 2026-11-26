---
title: "F06: blokady chronią spójność historii"
author: User
date: 2026-11-22
branch: main
id: l-552b5ed3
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

`zablokuj_liste_do_migawki` blokuje listę, jej kategorie i produkty przed utworzeniem migawki, aby kopia i zerowanie koszyka dotyczyły spójnego stanu.

## Watch out

`zapisz_kopie_historii` ponownie sprawdza najstarszą kopię pod blokadą; po równoległej zmianie wymagane jest nowe potwierdzenie zastąpienia.
