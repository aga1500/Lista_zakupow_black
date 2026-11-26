---
title: "Faza C F05: rezerwacja chroni przed ponowieniem wysyłki"
author: Aga1500
date: 2026-11-26
branch: main
id: l-236a1015
scope: repo
status: active
src: agent
touches:
  - app/udostepnianie.tsx
  - docs/plan.md
  - src/api-zaproszen.mjs
  - test/integracja-zaproszenie-email.cjs
  - test/poczta.test.cjs
  - test/serwer-smtp.test.cjs
---

## Decided
`rezerwuj_wysylke_zaproszenia` zapisuje losowy identyfikator próby przed wysyłką, aby powtórzone żądanie nie uruchomiło jej drugi raz.

## Tried and ruled out
Samo sprawdzanie aktywnych zaproszeń nie zapobiega równoczesnym powtórzeniom żądania.

## Watch out
Rezerwacja może pozostać mimo braku wysyłki, a odpowiedź SMTP może być niejednoznaczna; nową próbę należy rozpocząć świadomie po sprawdzeniu zaproszeń.
