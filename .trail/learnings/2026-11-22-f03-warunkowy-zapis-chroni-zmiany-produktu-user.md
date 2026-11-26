---
title: "F03: warunkowy zapis chroni zmiany produktu"
author: User
date: 2026-11-22
branch: main
id: l-5f9e5157
scope: repo
status: active
src: agent
touches:
  - README.md
  - docs/funkcje/F00-fundament.md
  - docs/funkcje/F01-konto.md
  - docs/funkcje/F02-lista-domyslna.md
  - docs/funkcje/F03-produkty.md
  - docs/funkcje/F06-historia.md
  - docs/plan.md
  - docs/specyfikacja.md
  - package-lock.json
  - package.json
---

## Decided

Migracja F03 blokuje bezpośrednią edycję produktów i kieruje zapis przez `zapisz_produkt`, aby nieaktualna wersja nie nadpisała nowszej zmiany.

## Watch out

Funkcja zapisu sprawdza obecnie właściciela listy; przy F05 trzeba rozszerzyć tę kontrolę o aktualnych uczestników i ponownie przetestować odebranie dostępu.
