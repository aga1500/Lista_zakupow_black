---
title: "Faza C F00: osobny tryb budowania podglądu"
author: Aga1500
date: 2026-12-12
branch: main
id: l-bd4b0667
scope: repo
status: active
src: agent
touches:
  - ".env.example"
  - README.md
  - docs/plan.md
  - src/konfiguracja.cjs
  - test/konfiguracja.test.cjs
  - test/uruchomienie.test.cjs
  - vite.config.mjs
---

## Decided
W `src/konfiguracja.cjs` i `vite.config.mjs` budowanie podglądu ma osobny, jawny tryb `preview`, który wymaga HTTPS Supabase i klucza publicznego. Lokalny test nadal dopuszcza tylko lokalną bazę.

## Tried and ruled out
Nie użyto lokalnej konfiguracji testowej do połączenia ze zdalną bazą, ponieważ mieszałoby to środowiska.

## Watch out
Workflow buduje artefakt bez publikacji; zaproszenia e-mail i docelowa konfiguracja usług wymagają osobnej weryfikacji.
