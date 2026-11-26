---
title: "Faza C F05: powtórzenie tworzenia linku używa tego samego kodu"
author: Aga1500
date: 2026-11-26
branch: main
id: l-d2e3ac08
scope: repo
status: active
src: agent
touches:
  - app/udostepnianie.tsx
  - docs/plan.md
  - test/integracja-historia.cjs
  - test/integracja-kolejnosc.cjs
  - test/integracja-udostepnianie.cjs
  - test/integracja-usuwanie-konta.cjs
---

## Decided

Przeglądarka generuje losowy kod linku, a `utworz_zaproszenie` zapisuje jego skrót i rozpoznaje powtórzenie dla tego samego autora i listy, żeby nie tworzyć dodatkowych zaproszeń.

## Watch out

Kod pozostaje w pamięci formularza do potwierdzenia; po przeładowaniu strony nie można go odzyskać z bazy. Wysyłka e-mail wymaga osobnej ochrony przed powtórzeniem.
