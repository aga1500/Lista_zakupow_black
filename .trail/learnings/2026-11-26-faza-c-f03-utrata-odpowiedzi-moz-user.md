---
title: "Faza C F03: utrata odpowiedzi może wywołać konflikt produktu"
author: User
date: 2026-11-26
branch: main
id: l-bfae0e52
scope: repo
status: active
src: agent
touches:
  - README.md
  - docs/funkcje/F00-fundament.md
  - docs/funkcje/F01-konto.md
  - docs/funkcje/F02-lista-domyslna.md
  - docs/funkcje/F03-produkty.md
  - docs/funkcje/F04-zakupy.md
  - docs/funkcje/F05-udostepnianie.md
  - docs/funkcje/F06-historia.md
  - docs/funkcje/F07-kolejnosc.md
  - docs/plan.md
---

## Decided

`app/lista.tsx` opisuje brak potwierdzenia zapisu produktu, ponieważ baza mogła przyjąć zmianę przed utratą odpowiedzi.

## Watch out

W próbie zerwania połączenia pośrednik otrzymał dwa żądania po jednym kliknięciu; kontrola wersji zapobiegła drugiej zmianie, ale źródło powtórzenia wymaga ustalenia.
