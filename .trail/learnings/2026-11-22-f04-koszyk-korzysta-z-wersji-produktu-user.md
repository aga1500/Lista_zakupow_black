---
title: "F04: koszyk korzysta z wersji produktu"
author: User
date: 2026-11-22
branch: main
id: l-acfc7d12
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
  - docs/funkcje/F06-historia.md
  - docs/plan.md
  - docs/specyfikacja.md
  - package-lock.json
---

## Decided

`ustaw_koszyk` sprawdza i zwiększa wersję produktu, aby równoległe zmiany koszyka i danych produktu nie nadpisywały się po cichu.

## Watch out

Funkcja sprawdza obecnie tylko właściciela; przy F05 trzeba uwzględnić aktualnych uczestników. Zakończenie zakupów w F06 musi zapisać ostatnią listę i wyzerować koszyk w jednej transakcji.
