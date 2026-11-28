# Testy wycofania transakcji F02 i F06

Cztery skrypty sprawdzają wycofanie operacji oraz ponowienie po syntetycznej awarii: tworzenia listy domyślnej, zakończenia zakupów, zapisu kopii przy limicie i wczytania historii. Każdy używa fikcyjnych danych, tworzy tymczasowy wyzwalacz i kończy transakcję poleceniem `ROLLBACK`. Skrypt F02 wywołuje tworzenie jako uwierzytelnione konto testowe; część jego kontroli oraz testy F06 wykonują się z uprawnieniami administratora.

Uruchamiaj je **wyłącznie na osobnym lokalnym stosie testowym**, bez innych użytkowników i równoległych testów. Skrypty korzystają z uprawnień administratora i tymczasowo dodają wyzwalacze do tabel; nie nadają się do bazy z prawdziwymi danymi. Nie testują uprawnień ani interfejsu. Docker i lokalny Supabase muszą być dostępne, a porty 60320–60322 wolne.

W PowerShellu, z katalogu projektu, przygotuj osobny katalog testowy i skopiuj aktualne migracje:

```powershell
New-Item -ItemType Directory -Force .faza-c-migracje-test/czysta-rollback/supabase/migrations | Out-Null
Copy-Item test/sql/supabase-config.toml .faza-c-migracje-test/czysta-rollback/supabase/config.toml
Copy-Item supabase/migrations/*.sql .faza-c-migracje-test/czysta-rollback/supabase/migrations/
npx supabase start --workdir .faza-c-migracje-test/czysta-rollback
```

Na nowej bazie lub po zweryfikowaniu, że ma aktualne migracje, wykonaj skrypty po kolei. Każde polecenie powinno zakończyć się komunikatem testu `OK`; błąd przerywa dany skrypt.

```powershell
Get-Content test/sql/f02-awaria-tworzenia.sql -Raw | docker exec -i supabase_db_moje_zakupy_rollback psql -U postgres -d postgres -v ON_ERROR_STOP=1
Get-Content test/sql/f06-awaria-zakonczenia.sql -Raw | docker exec -i supabase_db_moje_zakupy_rollback psql -U postgres -d postgres -v ON_ERROR_STOP=1
Get-Content test/sql/f06-awaria-zapisu.sql -Raw | docker exec -i supabase_db_moje_zakupy_rollback psql -U postgres -d postgres -v ON_ERROR_STOP=1
Get-Content test/sql/f06-awaria-wczytania.sql -Raw | docker exec -i supabase_db_moje_zakupy_rollback psql -U postgres -d postgres -v ON_ERROR_STOP=1
npx supabase stop --project-id moje_zakupy_rollback
```

Zatrzymanie pozostawia lokalny wolumen. Testy nie są uruchamiane przez `npm test`; wymagają osobnego stosu i jawnego uruchomienia. Nie kopiuj konfiguracji ani danych produkcyjnych do katalogu testowego.
