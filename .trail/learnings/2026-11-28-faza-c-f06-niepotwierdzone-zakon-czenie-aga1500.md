---
title: "Faza C F06: niepotwierdzone zakończenie trzeba rozstrzygnąć"
author: Aga1500
date: 2026-11-28
branch: main
id: l-9eaaccda
scope: repo
status: active
src: agent
touches:
  - app/zakupy.tsx
  - docs/plan.md
---

## Decided
`app/zakupy.tsx` wykrywa zachowaną próbę i blokuje oznaczanie koszyka do jej ponowienia albo świadomego rozpoczęcia nowych zakupów.

## Tried and ruled out
Samo zachowanie identyfikatora bez ostrzeżenia mogło pomylić nowe zakupy z ponowieniem starej próby.

## Watch out
Przed rozpoczęciem nowych zakupów użytkownik powinien sprawdzić historię; wcześniejsza operacja może jeszcze trwać.
