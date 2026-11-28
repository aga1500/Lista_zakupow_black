---
title: "Faza C F07: fokus po nadpisaniu konfliktu"
author: Aga1500
date: 2026-11-28
branch: main
id: l-fdfdb3e0
scope: repo
status: active
src: agent
touches:
  - app/kolejnosc.tsx
  - docs/plan.md
---

## Decided
W `app/kolejnosc.tsx` po nadpisaniu konfliktu klawiaturą fokus wraca do nagłówka sekcji, jeśli w trakcie zapisu pozostał na początku strony. Użytkownik zachowuje punkt orientacji po świadomym wyborze.
## Tried and ruled out
Powrót fokusu po ruchu i ponowieniu nie obejmował przycisku „Nadpisz kolejność”, który znika po zapisie.
## Watch out
Sprawdzono konflikt kategorii i produktów w dwóch widokach tej samej sesji; czytnik ekranu i dotyk wymagają osobnej oceny.
