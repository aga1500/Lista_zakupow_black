# Design system — inspiracja WHOOP

## Zakres i źródła

Dokument opisuje kierunek projektowy mobilnej aplikacji inspirowanej WHOOP: ciemny, uporządkowany interfejs, w którym najważniejsze są dane i ich interpretacja. Wskazana kolekcja [WHOOP iOS w Mobbin](https://mobbin.com/apps/whoop-ios-f2d3db04-8fb3-4e1d-ada4-f5dc133be818/ff42691a-a36c-4a33-80c5-a349c719dfcb/screens) wymaga logowania i nie była dostępna do bezpośredniej analizy. Dlatego poniższe tokeny, wymiary i szczegóły komponentów są **propozycją**, a nie dokładnym odwzorowaniem tej wersji aplikacji. Funkcjonalny punkt odniesienia stanowią [opis ekranu głównego WHOOP](https://www.whoop.com/us/en/thelocker/the-all-new-whoop-home-screen/) i [instrukcja nawigacji](https://support.whoop.com/s/article/Navigating-the-WHOOP-Mobile-App?language=en_US).

## Charakter produktu

- **Sportowy i rzeczowy:** duże liczby, krótkie etykiety, minimum dekoracji.
- **Spokojny i czytelny:** ciemne powierzchnie, wyraźna hierarchia oraz oszczędne użycie kolorów.
- **Dane prowadzą do działania:** wynik zawsze ma nazwę, jednostkę i krótki kontekst; szczegóły są dostępne po dotknięciu.
- **Mobile first:** jeden główny strumień treści, wygodne cele dotykowe i stała nawigacja dolna.

## Kolory

Proponowana paleta startowa — wartości do weryfikacji wizualnej podczas implementacji.

| Token | Wartość | Zastosowanie |
| --- | --- | --- |
| `--bg` | `#0B0D0E` | tło aplikacji |
| `--surface` | `#171A1C` | karty i panele |
| `--surface-raised` | `#222629` | elementy aktywne, pola |
| `--border` | `#343A3E` | subtelne obramowania i separatory |
| `--text-primary` | `#F5F7F7` | wyniki, nagłówki, akcje |
| `--text-secondary` | `#A4ADB0` | opisy i etykiety |
| `--text-muted` | `#778185` | informacje pomocnicze |
| `--sleep` | `#4AA8E8` | sen i dane powiązane |
| `--recovery` | `#44D17A` | dobra regeneracja |
| `--strain` | `#42B9DA` | wysiłek i aktywność |
| `--warning` | `#F2C94C` | umiarkowany wynik lub uwaga |
| `--critical` | `#F05B5B` | niski wynik lub błąd |

Kolor jest nośnikiem znaczenia, nie dekoracją. Nie polegaj wyłącznie na kolorze: dodaj tekst, wartość lub ikonę. Sprawdź kontrast tekstu i kontrolek w rzeczywistej implementacji.

## Typografia

Stosuj systemowy krój iOS (SF Pro); na innych platformach użyj systemowego bezszeryfowego odpowiednika. Wartości liczbowe powinny korzystać z cyfr tabelarycznych, jeśli font je obsługuje.

| Rola | Rozmiar / interlinia | Waga |
| --- | --- | --- |
| Duży wynik | 36–44 / 1,0–1,1 | 600–700 |
| Tytuł ekranu | 26–30 / 1,15 | 700 |
| Nagłówek sekcji | 18–20 / 1,25 | 600–700 |
| Tekst podstawowy | 15–16 / 1,4 | 400–500 |
| Etykieta i opis | 12–13 / 1,3 | 500–600 |

Krótkie etykiety metryk mogą być zapisane wersalikami z lekkim światłem między literami. Tekst objaśniający pozostaje w zwykłym zapisie i nie powinien być zbyt drobny.

## Układ i odstępy

- Przyjmij bazową siatkę 4 px: 4, 8, 12, 16, 24 i 32 px.
- Margines poziomy ekranu: około 16–20 px; odstęp między sekcjami: 24–32 px.
- Karty: wewnętrzny odstęp 16–20 px, promień 12–16 px, bez mocnego cienia.
- Wysokość interaktywnych elementów: co najmniej 44 × 44 pt na iOS.
- Uwzględnij safe areas, skalowanie tekstu i miejsce na dolną nawigację.

## Komponenty

### Nawigacja

Dolny pasek zapewnia dostęp do głównych obszarów produktu. Aktywny element wyróżnia jasna ikona i etykieta; nieaktywny pozostaje przygaszony. Stosuj 3–5 równorzędnych pozycji oraz spójne ikony o prostym obrysie. U góry ekranu umieść tytuł oraz, zależnie od potrzeb, profil lub status urządzenia.

### Pierścienie metryk

Na ekranie głównym zestaw trzy kluczowe wskaźniki: sen, regenerację i wysiłek. Każdy pierścień ma nazwę, dużą wartość, jednostkę oraz kolorową część postępu na stonowanym torze. Dotknięcie otwiera szczegóły metryki. Wartość i etykieta muszą pozostać czytelne także bez interpretacji koloru. Dla braku danych pokaż „Brak danych”, a nie zero.

### Karty i listy

Karta zawiera zwięzły tytuł, wartość lub wniosek i opcjonalną akcję. Całą kartę oznacz jako interaktywną tylko wtedy, gdy rzeczywiście prowadzi do szczegółów. W listach aktywności używaj ikony, nazwy, czasu i jednej najważniejszej wartości; oddzielaj wiersze cienką linią lub odstępem.

### Wykresy

Stosuj proste wykresy liniowe i słupkowe na ciemnym tle, z ograniczoną liczbą linii pomocniczych. Pokazuj zakres czasu, jednostki i wartości skrajne lub wybraną wartość. Kolor serii powinien odpowiadać metryce. Zapewnij tekstowe podsumowanie trendu i dostęp do wartości bez konieczności rozróżniania kolorów.

### Przyciski i pola

Przycisk główny: jasne wypełnienie, ciemny tekst, wyraźna etykieta opisująca działanie. Przycisk drugorzędny: ciemna powierzchnia lub obrys i jasny tekst. Pola formularza powinny mieć stałą widoczną etykietę, czytelny stan fokusu i komunikat błędu pod polem. Nie używaj placeholdera jako jedynej etykiety.

## Wzorce ekranów

1. **Ekran główny:** nagłówek i data, trzy najważniejsze metryki, zwięzły wniosek, lista aktywności i dalsze karty danych w pionowym strumieniu.
2. **Szczegóły metryki:** nazwa i bieżący wynik na górze, krótka interpretacja, wykres w czasie, następnie dane składowe i wyjaśnienie.
3. **Historia:** wybór zakresu czasu, wykres trendu i lista szczegółów; zachowaj spójny kolor metryki między ekranami.
4. **Dodawanie aktywności:** prosty formularz, wyraźny przycisk zapisu oraz czytelne potwierdzenie lub komunikat błędu.

## Stany i dostępność

Zaprojektuj stany ładowania, pusty, brak połączenia, błąd oraz sukces. Placeholder ładowania powinien zachowywać wymiary docelowej treści; przy błędzie podaj możliwą następną akcję. Wspieraj VoiceOver, Dynamic Type, widoczny fokus, ograniczenie animacji oraz odpowiedni kontrast. Pierścienie i wykresy opisuj tekstowo wraz z jednostką, okresem i znaczeniem wyniku. Animacje zmian wartości powinny być krótkie i możliwe do ograniczenia w ustawieniach systemu.

## Zasady treści

Pisz krótko i konkretnie. Najpierw podawaj wynik, potem jego znaczenie i ewentualne działanie. Nie przedstawiaj przykładowych danych jako rzeczywistych pomiarów ani nie sugeruj diagnozy medycznej. Nazwy i jednostki metryk muszą być konsekwentne w całym produkcie.
