---
title: "Faza C F07: zerwanie odpowiedzi może powtórzyć żądanie"
author: Aga1500
date: 2026-11-28
branch: main
id: l-d5ee5d54
scope: repo
status: active
src: agent
touches:
  - docs/plan.md
---

## Decided
Wersjonowanie operacji kolejności zatrzymuje powtórny zapis po zmianie wersji.

## Tried and ruled out
Jedno kliknięcie w próbie nie oznaczało jednego żądania — po zerwaniu odpowiedzi pośrednik otrzymał dwa.

## Watch out
Konflikt po ponowieniu może dotyczyć własnego wcześniejszego zapisu; odświeżenie pokazuje stan bazy.
