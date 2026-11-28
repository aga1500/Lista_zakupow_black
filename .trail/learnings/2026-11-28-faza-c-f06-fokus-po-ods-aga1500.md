---
title: "Faza C F06: fokus po odświeżeniu historii"
author: Aga1500
date: 2026-11-28
branch: main
id: l-e5439491
scope: repo
status: active
src: agent
touches:
  - app/historia.tsx
  - docs/plan.md
---

## Decided
W `app/historia.tsx` po odświeżeniu historii z komunikatu błędu fokus wraca do przycisku zapisu, aby zachować pozycję klawiatury.
## Tried and ruled out
Pozostawienie fokusu na usuwanym przycisku odświeżania powodowało powrót na początek strony.
## Watch out
Sprawdzono błąd przed zapisem i ręczne ponowienie przy limicie; nie sprawdzono czytnika ekranu.
