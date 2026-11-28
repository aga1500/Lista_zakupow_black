---
title: "Faza C F07: fokus po ponowieniu kolejności"
author: Aga1500
date: 2026-11-28
branch: main
id: l-8726fb57
scope: repo
status: active
src: agent
touches:
  - app/kolejnosc.tsx
  - docs/plan.md
---

## Decided
W `app/kolejnosc.tsx` ponowienie zapisu klawiaturą przywraca fokus do nagłówka sekcji, jeśli podczas żądania fokus pozostał na początku strony. Pozwala to kontynuować obsługę po błędzie.
## Tried and ruled out
Sam powrót fokusu po pierwszym ruchu nie obejmował przycisku „Ponów zapis”, który znika po powodzeniu.
## Watch out
Sprawdzono błąd przed zapisem i ponowienie dla kategorii oraz produktów; konflikt, czytnik ekranu i dotyk wymagają osobnej oceny.
