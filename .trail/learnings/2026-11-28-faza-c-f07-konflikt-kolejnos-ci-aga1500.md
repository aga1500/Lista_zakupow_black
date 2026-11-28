---
title: "Faza C F07: konflikt kolejności może wynikać z własnego zapisu"
author: Aga1500
date: 2026-11-28
branch: main
id: l-907dc22b
scope: repo
status: active
src: agent
touches:
  - app/kolejnosc.tsx
  - docs/plan.md
---

## Decided
`app/kolejnosc.tsx` opisuje brak potwierdzenia oraz zmianę od ostatniego odczytu, ponieważ odpowiedź może zaginąć po zapisie.

## Tried and ruled out
Przypisywanie konfliktu innej sesji było nieprawidłowe przy ponowieniu własnej zmiany.

## Watch out
Odświeżenie pokazuje stan bazy; nadpisanie nadal wymaga świadomej decyzji użytkownika.
