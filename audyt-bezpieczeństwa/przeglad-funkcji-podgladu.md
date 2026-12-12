# Przegląd 20 funkcji z raportu Security Advisor

12.12.2026. Raport właścicielki wskazał 20 funkcji aplikacji dostępnych dla roli `authenticated` jako `SECURITY DEFINER`. Poniższe porównanie dotyczy migracji i istniejących testów repozytorium oraz wyników wcześniej opisanych w protokole; nie oznacza nowego uruchomienia testów ani potwierdzenia definicji w zdalnym projekcie. Rejestracja jest włączona, więc dowolny zarejestrowany użytkownik może mieć rolę `authenticated`: dla każdej operacji konieczne jest sprawdzenie uprawnień wewnątrz funkcji. Dostęp anon do funkcji `rls_auto_enable` omówiono osobno w planie.

| Funkcja | Rola w aplikacji i dowody z testów | Ograniczenia oceny |
| --- | --- | --- |
| `cofnij_zaproszenie` | Cofnięcie zaproszenia; `integracja-udostepnianie` sprawdza odmowę innej osobie i powodzenie właściciela. | Nie sprawdzono tu aktualnej definicji zdalnej. |
| `czy_przyjeto_zaproszenie` | Status przyjęcia; `integracja-udostepnianie` sprawdza przyjmującego, inną osobę, anon oraz odebranie dostępu. | Należy potwierdzić zgodność z wdrożoną migracją. |
| `lista_uczestnikow` | Odczyt nazw członków; `integracja-udostepnianie` sprawdza uczestnika i brak adresów e-mail. | Osobny bezpośredni test obcego konta dla tej funkcji nie jest wskazany w tym pliku. |
| `lista_zaproszen` | Odczyt aktywnych zaproszeń; `integracja-udostepnianie` sprawdza widok uczestnika, testy równoczesności także używają funkcji. | Osobny bezpośredni test obcego konta dla tej funkcji wymaga potwierdzenia. |
| `ma_dostep_lista` | Funkcja pomocnicza polityk sprawdza bieżący identyfikator konta i członkostwo; istnieją testy izolacji list. | Brak wskazanego w testach integracyjnych bezpośredniego wywołania funkcji dla wszystkich ról. |
| `odbierz_dostep` | Właściciel odbiera dostęp; `integracja-udostepnianie` sprawdza odmowę uczestnikowi i następstwa odebrania. | Próby lokalne nie obejmują wszystkich przeplotów. |
| `przyjmij_zaproszenie` | Przyjęcie przez posiadacza kodu; `integracja-udostepnianie` obejmuje anon, zużycie i cofnięcie. | Dostępność kodu zaproszenia jest częścią modelu uprawnień. |
| `rezerwuj_wysylke_zaproszenia` | Rezerwacja próby wysyłki; `integracja-zaproszenie-email` sprawdza odmowę obcemu i po odebraniu dostępu. | Wyniki nie potwierdzają konfiguracji zdalnej funkcji Edge. |
| `ustaw_kolejnosc_kategorii` | Zmiana kolejności; `integracja-kolejnosc` sprawdza obce konto, konflikt oraz odebrany dostęp. | Testy nie wyczerpują przeplotów. |
| `ustaw_kolejnosc_produktow` | Zmiana kolejności produktów; `integracja-kolejnosc` sprawdza konflikt i dostęp po odebraniu. | Szczegóły pozostałych ról wymagają potwierdzenia dla zdalnego projektu. |
| `ustaw_koszyk` | Oznaczenie osobiste; `integracja-osobiste-koszyki` sprawdza odmowę obcemu i odrębne koszyki. | Testowane przypadki nie obejmują wszystkich awarii. |
| `usun_wlasne_konto` | Usuwa konto bieżącej sesji; `integracja-usuwanie-konta` sprawdza anon oraz przekazanie listy. | Nie ocenia procedur dostawcy ani interfejsu wszystkich błędów. |
| `utworz_zaproszenie` | Tworzenie linku; `integracja-udostepnianie` sprawdza obce konto, odebranie dostępu i ponowienia. | Test zdalnego źródła i ograniczeń usługi pozostaje osobny. |
| `utworz_zaproszenie_do_wyslania` | Tworzenie zaproszenia do wysyłki; `integracja-odebranie-rownoczesnie` obejmuje operację przy odbieraniu dostępu. | Osobny test bezpośredni obcego konta nie został wskazany. |
| `wczytaj_historie` | Wczytanie prywatnej kopii; `integracja-historia` obejmuje obcego i wewnętrzną funkcję. | Nie obejmuje wszystkich ponowień na innym urządzeniu. |
| `wyczysc_wybor_listy` | Czyszczenie wyboru; `integracja-wyczysc-liste` sprawdza obce konto, odebranie i konflikt. | Aktualna definicja zdalna nie została porównana. |
| `zakoncz_zakupy` | Zakończenie zakupów; `integracja-historia` obejmuje ponowienie i odmowę po odebraniu dostępu. | Osobna próba obcego konta i wszystkie przeploty wymagają potwierdzenia. |
| `zapisz_kopie_historii` | Zapis historii; `integracja-historia` sprawdza obce konto i dostęp do funkcji wewnętrznej. | Aktualna definicja zdalna nie została porównana. |
| `zapisz_produkt` | Zapis produktu; `integracja-produkty` sprawdza obce konto i konflikt wersji. | Aktualna definicja zdalna nie została porównana. |
| `zmien_nazwe_kategorii` | Zmiana nazwy; `integracja-usuwanie-produktow` sprawdza dostęp po odebraniu. | Aktualna definicja zdalna nie została porównana. |

Wniosek: same ostrzeżenia nie dowodzą luki; nie należy hurtowo odbierać EXECUTE, bo funkcje są używane przez aplikację lub polityki. Przed szerszym uruchomieniem trzeba porównać sygnatury i definicje zdalne z migracjami oraz uzupełnić wskazane negatywne próby na osobnych fikcyjnych kontach. Nie wprowadzono zmian zdalnych ani nie odczytano danych list i kont.

12.12.2026: `test/sql/f00-dostep-funkcji.sql` wykonał odrzucone próby odczytu uczestników i zaproszeń oraz utworzenia zaproszenia do wysyłki przez obce konto i konto po odebraniu dostępu. Sprawdził także wynik pomocniczej funkcji dostępu i brak EXECUTE dla anon w odizolowanej bazie; transakcję wycofano. Nie objęto HTTP ani konfiguracji zdalnej. Przygotowano odciski definicji tej bazy w `odciski-funkcji-lokalnych.txt`.

Właścicielka przekazała wynik odczytu odcisków ze zdalnego projektu. Wszystkie 20 nazw i odcisków `md5(pg_get_functiondef(...))` zgadzało się z odrębną lokalną bazą, w której zastosowano migracje. Porównanie sprawdza reprezentację definicji funkcji, ale nie potwierdza zgodności ich właścicieli, uprawnień EXECUTE, polityk tabel, ustawień Auth ani wyników działania przez zdalne API. Danych użytkowników i list nie odczytywano.
