---
title: "F05: wysyłka zaproszeń wymaga autoryzacji serwera"
author: User
date: 2026-11-23
branch: main
id: l-68568171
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

`api-zaproszen.mjs` weryfikuje sesję i tworzy zaproszenie z uprawnieniami użytkownika, a dane SMTP pozostają w procesie serwerowym.

## Watch out

Przy błędzie poczty serwer próbuje cofnąć utworzone zaproszenie; jeśli nie uda się potwierdzić wyniku, użytkownik powinien sprawdzić aktywne zaproszenia przed ponowieniem.
