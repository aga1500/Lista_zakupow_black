---
title: "Faza C F07: fokus po zmianie kolejności klawiaturą"
author: Aga1500
date: 2026-11-28
branch: main
id: l-17e47697
scope: repo
status: active
src: agent
touches:
  - app/kolejnosc.tsx
---

## Decided
W `app/kolejnosc.tsx` po zmianie wywołanej klawiaturą fokus wraca do nagłówka sekcji, jeżeli w trakcie zapisu pozostał na początku strony. Pozwala to kontynuować obsługę bez cofania się na początek aplikacji.
## Tried and ruled out
Wyłączenie użytego przycisku podczas żądania powodowało utratę fokusu po zmianie kategorii i produktu.
## Watch out
Sprawdzono udany zapis klawiaturą; zachowanie podczas awarii, konfliktu, z czytnikiem ekranu i na urządzeniu dotykowym wymaga dalszej weryfikacji.
