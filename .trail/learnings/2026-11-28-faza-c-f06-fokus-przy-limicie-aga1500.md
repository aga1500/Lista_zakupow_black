---
title: "Faza C F06: fokus przy limicie historii"
author: Aga1500
date: 2026-11-28
branch: main
id: l-554df6fb
scope: repo
status: active
src: agent
touches:
  - app/historia.tsx
  - docs/plan.md
---

## Decided
W `app/historia.tsx` przycisk zapisu historii pozostaje w kolejności klawiatury i ma `aria-disabled`, aby fokus nie znikał podczas żądania i ostrzeżenia. Kod blokuje ponowne uruchomienie, a po anulowaniu przywraca fokus na zapis.
## Tried and ruled out
Wyłączenie przycisku przez `disabled` powodowało powrót fokusu na początek strony.
## Watch out
Próbę wykonano klawiaturą i w drzewie dostępności, bez czytnika ekranu.
