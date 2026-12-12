---
title: "Faza C F05: fokus po utworzeniu linku"
author: Aga1500
date: 2026-12-12
branch: main
id: l-b71b158f
scope: repo
status: active
src: agent
touches:
  - app/udostepnianie.tsx
  - docs/plan.md
---

## Decided
W `app/udostepnianie.tsx` przycisk tworzenia linku zachowuje fokus podczas zapisu; ponowne uruchomienie blokuje kod, aby nie tworzyć przypadkowo kolejnych zaproszeń.

## Tried and ruled out
Wyłączenie przycisku przez `disabled` przenosiło fokus na początek strony.

## Watch out
Sprawdzono pomyślne utworzenie klawiaturą i przejście do kopiowania; błąd połączenia i czytnik ekranu wymagają osobnej próby.
