---
title: "Faza C F05: blokada listy przy odebraniu dostępu"
author: Aga1500
date: 2026-11-28
branch: main
id: l-c48c8897
scope: repo
status: active
src: agent
touches:
  - docs/plan.md
  - test/sql/README.md
---

## Decided
`odbierz_dostep` i operacje zapisu blokują wiersz listy oraz ponownie sprawdzają dostęp, aby zakończone odebranie nie poprzedzało opóźnionego zapisu.

## Tried and ruled out
Samo sprawdzenie dostępu przed zapisem pozwoliło na zmianę koszyka lub dodanie produktu już po odebraniu uprawnień.

## Watch out
Operacje dotyczące zaproszeń blokują najpierw listę, aby ograniczyć ryzyko zakleszczeń. Odpowiedź na odczyt rozpoczęty przed odebraniem może nadejść później.
