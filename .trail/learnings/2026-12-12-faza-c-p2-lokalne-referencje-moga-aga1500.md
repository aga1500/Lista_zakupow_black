---
title: "Faza C P2: lokalne referencje mogą obejmować pliki testowe"
author: Aga1500
date: 2026-12-12
branch: main
id: l-ab8a9734
scope: repo
status: active
src: agent
touches:
  - docs/plan.md
---

## Decided
Przy kontroli historii Git uwzględniaj osobno gałęzie i tagi oraz wewnętrzne referencje robocze, ponieważ mogą obejmować inne pliki.

## Tried and ruled out
Samo sprawdzenie gałęzi i tagów nie wykazało testowego klucza obecnego w lokalnej referencji Codex.

## Watch out
Próba dotyczyła lokalnego klucza serwera testowego; przed udostępnieniem lokalnych referencji lub katalogu testowego trzeba sprawdzić ich zawartość.
