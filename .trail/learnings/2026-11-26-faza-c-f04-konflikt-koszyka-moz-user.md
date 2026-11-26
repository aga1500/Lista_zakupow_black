---
title: "Faza C F04: konflikt koszyka może wynikać z utraty odpowiedzi"
author: User
date: 2026-11-26
branch: main
id: l-920a7914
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

`app/zakupy.tsx` opisuje niepewny wynik zapisu koszyka i konflikt bez wskazywania innej sesji, ponieważ odpowiedź mogła zaginąć po zapisie.

## Watch out

Powtórzone żądanie po zerwaniu połączenia zostało odrzucone dzięki wersji produktu; przed zakończeniem zakupów trzeba rozstrzygnąć niepotwierdzone oznaczenie.
