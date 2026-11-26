---
title: "Faza C F02: sprawdzenie stanu po utracie odpowiedzi"
author: User
date: 2026-11-26
branch: main
id: l-6f2ea137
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

`app/lista.tsx` pozwala sprawdzić stan listy po błędzie tworzenia, ponieważ transakcja mogła się powieść mimo utraty odpowiedzi.

## Watch out

Ponowienie tworzenia bez sprawdzenia może ponownie zwrócić błąd, choć lista już istnieje; przy nieudanym zapisie wpisy muszą pozostać w formularzu.
