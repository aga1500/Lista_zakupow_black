---
title: "Faza C F03: transport może powtórzyć zapis produktu"
author: User
date: 2026-11-26
branch: main
id: l-358179aa
scope: repo
status: active
replaces: l-bfae0e52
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

W syntetycznej próbie pojedynczy fetch w przeglądarce wbudowanej dotarł dwa razy do serwera po zerwaniu połączenia; klient Supabase w Node wysłał jedno żądanie. Kontrola wersji F03 zapobiegła drugiej zmianie, ale zachowanie innych przeglądarek i pozostałych operacji wymaga oceny.
