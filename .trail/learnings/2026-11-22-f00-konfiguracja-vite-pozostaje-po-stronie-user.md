---
title: "F00: konfiguracja Vite pozostaje po stronie procesu"
author: User
date: 2026-11-22
branch: main
id: l-3666ff6a
scope: repo
status: active
src: agent
touches:
  - README.md
  - docs/funkcje/F00-fundament.md
  - docs/plan.md
  - package-lock.json
  - package.json
---

## Decided

`vite.config.mjs` wyłącza odczyt plików `.env` i uruchamia walidator przed startem, budowaniem oraz podglądem, aby wymusić jawną konfigurację testową.

## Watch out

Zmienne z prefiksem `MOJE_ZAKUPY_PUBLIC_` mogą trafić do przeglądarki, więc nie mogą zawierać sekretów.
