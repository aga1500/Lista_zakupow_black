---
title: "Faza C F03: fokus po błędzie czyszczenia listy"
author: Aga1500
date: 2026-12-12
branch: main
id: l-a97b5837
scope: repo
status: active
src: agent
touches:
  - app/kolejnosc.tsx
  - app/lista.tsx
  - app/style.css
  - docs/funkcje/F03-produkty.md
  - docs/plan.md
  - docs/specyfikacja.md
---

## Decided
W `app/lista.tsx` komunikat błędu czyszczenia pojawia się przy użytym przycisku i po odświeżeniu otrzymuje fokus, aby użytkownik nie tracił miejsca.

## Tried and ruled out
Bez przywrócenia fokusu odświeżenie listy przenosiło go na początek strony.

## Watch out
Sprawdzono próbę błędu przed zapisem i drzewo dostępności; rzeczywisty czytnik ekranu wymaga osobnego testu.
