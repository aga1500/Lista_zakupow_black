---
title: "F01: publiczna konfiguracja klienta Supabase"
author: User
date: 2026-11-22
branch: main
id: l-ea6c1c2e
scope: repo
status: active
src: agent
touches:
  - README.md
  - docs/funkcje/F00-fundament.md
  - docs/funkcje/F01-konto.md
  - docs/funkcje/F06-historia.md
  - docs/plan.md
  - package-lock.json
  - package.json
  - src/konfiguracja.cjs
  - test/konfiguracja.test.cjs
---

## Decided

`vite.config.mjs` przekazuje adres lokalnego Supabase i klucz publiczny do kodu przeglądarki, ponieważ klient uwierzytelniania ich potrzebuje. `src/konfiguracja.cjs` odrzuca rozpoznane klucze uprzywilejowane przed uruchomieniem.

## Watch out

Klucz publiczny nie zastępuje reguł dostępu w bazie; autoryzację list trzeba sprawdzić niezależnie.
