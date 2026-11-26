---
title: "Faza C F05: test usuwania konta wskazuje konkretny kontener"
author: User
date: 2026-11-23
branch: main
id: l-ae957132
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

Test `test/integracja-usuwanie-konta.cjs` odrzuca inny port niż 54321, ponieważ jego końcowa kontrola SQL odczytuje bazę pierwotnego lokalnego stosu.

## Watch out

Przed uruchomieniem testu na osobnym stosie trzeba powiązać kontrolę kontenera z testowanym adresem; inaczej wynik może być mylący.
