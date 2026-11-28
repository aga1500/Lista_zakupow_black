---
title: "Faza C F06: wczytanie historii może utworzyć kopię bez odpowiedzi"
author: Aga1500
date: 2026-11-28
branch: main
id: l-48598106
scope: repo
status: active
src: agent
touches:
  - app/historia.tsx
  - docs/plan.md
---

## Decided
`app/historia.tsx` ostrzega o możliwym utworzeniu prywatnej kopii i pozwala odświeżyć stronę przed ponowieniem.

## Tried and ruled out
Komunikat o nieudanym wczytaniu zachęcał do ponowienia, mimo że kopia mogła już istnieć.

## Watch out
Własne listy mają jednakowe opisy, a ponowienie może utworzyć kolejną kopię; rozróżnienie list i deduplikacja wymagają dalszej pracy.
