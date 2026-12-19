# Raport z testów aplikacji Brrn 1.4.0

Raport generuje się automatycznie przy każdym pakowaniu projektu. Opisuje stan kodu z tej paczki.

## Jak testowane

Testy opisane niżej nie używają kompilatora Garmina ani zegarka (kompilację i próby na zegarku wykonuje autor osobno). Prawdziwe pliki `source/*.mc` wykonuje interpreter Monkey C z podstawionym zegarkiem (folder `testy/`): przyciski, dotyk, timer, tętno, GPS, zapis aktywności FIT, pamięć ustawień i ekran. Interpreter jest surowy: nieznana nazwa, zła liczba argumentów, `null` w obliczeniach, wyjście poza tablicę, błędny typ pola FIT czy przekroczenie limitu 32 bajtów na pola kończą test błędem.

## Wynik

- **Scenariusze funkcjonalne:** 40, sprawdzeń 3521, nieudanych 0.
- **Test mutacyjny:** 108 z 108 celowo wprowadzonych błędów wykrytych.
- **Pokrycie kodu:** testy wykonują 1885 z 1887 instrukcji kodu aplikacji, a z 619 warunków 610 sprawdzają w obie strony. Pozostałe (2 instrukcje, 9 warunków) są zostawione celowo i wymienione niżej. Niewyjaśnionych: 0.
- **Martwy kod i zasoby:** 0 nieużywanych funkcji, stałych, zmiennych, importów, napisów, czcionek i ustawień; napisy są kompletne w obu językach, pola aktywności zgodne z kodem.
- **Nazwy API Garmina użyte w kodzie:** 214. Porównanie z kodem referencyjnym (oficjalne przykłady Garmina i otwarte aplikacje) nie zostało wykonane w tej wersji – kod referencyjny nie był dostępny w środowisku testowym.
- **Układ ekranów:** 512 wyrenderowanych ekranów w 16 konfiguracjach, kolizji na wspieranych rozmiarach: 0.

## Scenariusze

| Scenariusz | Sprawdzeń | Nieudanych |
|---|---|---|
| 1. Morsowanie: pełna sesja, zapis, pola FIT, statystyki | 43 | 0 |
| 2. Sauna: pomiń samopoczucie, odrzuć aktywność | 17 | 0 |
| 3. Sesja, osobne aktywności: 3 rundy = 6 zapisów | 48 | 0 |
| 4. Sesja jako 1 aktywność: okrążenia i sumy | 19 | 0 |
| 4b. Limit 32 bajtów na pola FIT, obcinanie długiej nazwy akwenu | 13 | 0 |
| 4c. Pominięte temperatury: odczyt z zegarka, pola FIT, zapamiętane wartości | 19 | 0 |
| 4d. Zmienność tętna: odstępy między uderzeniami, RMSSD, zapis, brak danych | 18 | 0 |
| 4e. Oddech, stres, Body Battery: strona ORGANIZM, podsumowanie, zapis | 20 | 0 |
| 4f. Pierścień po celu, wykres tętna, metryki zegarka, pogoda, podświetlenie | 45 | 0 |
| 4h. Temperatura przed każdą sauną (ustawienie), tętno bieżące na stronie Godzina | 24 | 0 |
| 4i. Licznik po wyjściu: pasek w przejściu (C) i pierścień na podsumowaniu (D) | 21 | 0 |
| 4j. START na każdej stronie danych kończy fazę i liczy ją do statystyk (mors, sauna, sesja) | 100 | 0 |
| 4k. Kropki przy tytułach stron w kolorze fazy | 10 | 0 |
| 4l. Odrzucenie bieżącej fazy: przytrzymanie BACK, albo UP przy ostrzeżeniu | 46 | 0 |
| 4m. Profile urządzeń z manifestu: pełny przebieg na każdym ekranie i zestawie funkcji | 89 | 0 |
| 4n. Zawodzące nagrywanie i szybki START po odrzuceniu: aplikacja działa dalej | 24 | 0 |
| 4o. START w czasie zapisu poprzedniej aktywności: zapamiętany, faza liczona od naciśnięcia | 50 | 0 |
| 4p. Samopoczucie po każdej fazie trafia do jej aktywności (osobne aktywności) | 10 | 0 |
| 4r. Pamięć czcionek: ładowane na żądanie, budżet na każdy rozmiar ekranu | 18 | 0 |
| 4s. Dotyk i długi BACK nic nie robią na żadnym ekranie (pot, woda, ręcznik) | 389 | 0 |
| 4t. Zapis: czas bez pytania o samopoczucie, okrążenia bez pustego końca, żadna wartość ustawiana poza nagrywaniem | 44 | 0 |
| 4u. Dane zapisane przez starsze wersje: brakujące pola statystyk i ostatnich wartości | 3 | 0 |
| 4v. Przesunięcie palcem dostarczane jako klawisz BACK (Forerunner 955): ignorowane od pierwszego ekranu | 87 | 0 |
| 4w. Przycisk BACK na zegarkach, które zgłaszają klawisze inaczej; ekran testu przycisków | 104 | 0 |
| 4x. Typ sauny: lista, pytanie przy każdej saunie, zapis; temperatura sauny co 1 stopień | 86 | 0 |
| 4y. Ustawienie „Sesja zaczyna od”: sauna (domyślnie) albo morsowanie | 75 | 0 |
| 4q. Body Battery: brak odczytu nie kasuje ostatniej wartości | 7 | 0 |
| 4z. Zegarki dotykowe (vívoactive, Venu, D2 Air, Legacy, Approach S50): przesunięcie góra/dół zastępuje UP/DOWN, reszta dotyku wyłączona; zegarki z przyciskami: dotyk wyłączony | 1017 | 0 |
| 4za. Audyt 1.3.1: wyciszenie alarmu przyciskiem BACK, długie przytrzymanie BACK zgłaszane na różne sposoby, sesja bez żadnej fazy, GPS, odmowa zapisu | 101 | 0 |
| 4zb. Audyt 1.4.0 (2): zamknięcie aplikacji w trakcie sesji, zapamiętany START, pasek faz przy 20 rundach, dane z zegarka i telefonu poza zakresem, rzadkie ścieżki | 752 | 0 |
| 5. Przerwanie sesji: BACK x2, wygaśnięcie ostrzeżenia, anulowanie | 41 | 0 |
| 6. Alerty: interwał, cel, limit czasu, oddech, limit tętna | 11 | 0 |
| 7. Strony danych UP/DOWN, kropki, godzina | 13 | 0 |
| 8. Menu i ustawienia na zegarku: każda opcja, pełne koło wartości | 85 | 0 |
| 9. Angielski, Fahrenheit, zegar 12 h | 12 | 0 |
| 10. Pamięć między uruchomieniami: sezony, przeglądanie lat | 10 | 0 |
| 11. Sytuacje brzegowe: zamknięcie w trakcie, brak tętna, brak wibracji, spóźnione tyknięcia, dotyk | 29 | 0 |
| 12. Wszystkie rozmiary ekranu: każdy stan się rysuje | 18 | 0 |
| 13. Test losowy: 60 000 przypadkowych naciśnięć | 1 | 0 |
| 14. Test losowy na zegarkach dotykowych i z przyciskami: gesty, różne sposoby zgłaszania klawiszy, awarie zapisu | 2 | 0 |

## Pokrycie kodu i martwy kod

Interpreter zapisuje, które instrukcje zostały wykonane i w którą stronę poszedł każdy warunek (`testy/coverage.js`). Instrukcja, której nie wykonuje żaden test, to albo martwy kod, albo ścieżka bez testu; warunek, który zawsze wypada tak samo, to albo zbędne sprawdzenie, albo brakujący test. Pakowanie projektu zatrzymuje się, gdy pojawi się taka pozycja spoza poniższej listy. Osobny skrypt (`testy/deadcode.py`) szuka nieużywanych funkcji, stałych, zmiennych, importów i zasobów.

Zostawione celowo:

| Plik | Funkcja | Co | Dlaczego zostaje |
|---|---|---|---|
| BrrnApp.mc | onStop | warunek zawsze prawdziwy: `if (flow != null) {` | system może zatrzymać aplikację, której nie zdążył uruchomić |
| Buttons.mc | onSelect | nie wykonuje się: `return false;` | domyślna obsługa START w klasie bazowej; każdy ekran ma własną |
| Menus.mc | drawMenuIcon | warunek zawsze prawdziwy: `} else if (icon == :icoSettings) {` | ostatnia pozycja listy nazw, zapisana jawnie dla czytelności |
| Menus.mc | onMain | warunek zawsze prawdziwy: `} else if (id == :settings) {` | ostatnia pozycja listy nazw, zapisana jawnie dla czytelności |
| Recorder.mc | resume | warunek zawsze prawdziwy: `if (session != null && !session.isRecording()) {` | pytanie zegarka o rzeczywisty stan nagrania |
| Recorder.mc | save | warunek zawsze prawdziwy: `if (!session.isRecording()) {` | pytanie zegarka o rzeczywisty stan nagrania |
| SessionModel.mc | next | warunek zawsze prawdziwy: `} else if (state == ST_PHASE) {` | START po zakończeniu sesji ma nic nie robić |
| SessionModel.mc | readWatchTemp | warunek zawsze prawdziwy: `if (it != null) {` | historia czujnika w zegarku; emulator zawsze ją tu zwraca |
| SessionModel.mc | readWatchTemp | warunek zawsze prawdziwy: `if (sample != null && sample.data != null) {` | historia czujnika w zegarku; emulator zawsze ma tu próbkę |
| Stats.mc | drawRows | warunek zawsze prawdziwy: `if (dy < rad) {` | chroni pierwiastek przed liczbą ujemną, gdyby wiersz trafił poza okrągły ekran |
| Util.mc | fitY | nie wykonuje się: `return y;` | napis za szeroki na każdą linię ekranu: rysowany w ostatnim sprawdzonym miejscu |

## Test mutacyjny

Do kopii kodu wprowadzany jest jeden celowy błąd, po czym uruchamiany jest cały zestaw. Błąd jest „wykryty”, jeśli choć jedno sprawdzenie się nie powiedzie.

| Wprowadzony błąd | Wykryty | Nieudanych sprawdzeń |
|---|---|---|
| faza sesji (osobne aktywności) nie jest zapisywana | tak | 1 |
| wibracja celu o sekundę za późno | tak | 1 |
| GPS nie jest wyłączany po sesji | tak | 1 |
| pola FIT przekraczają 32 bajty | tak | 1 |
| brak pauzy po zapisie aktywności | tak | 1 |
| jedno BACK kończy sesję | tak | 1 |
| rekord sauny nie jest zapisywany | tak | 1 |
| zły format czasu | tak | 1 |
| UP na pierwszej stronie daje stronę -1 | tak | 1 |
| ustawienia listowe zapisują zawsze pierwszą wartość | tak | 1 |
| sesja bez limitu rund kończy się po 20 rundach | tak | 1 |
| brak okrążeń w trybie jednej aktywności | tak | 1 |
| temperatura w °F zapisana bez przeliczenia | tak | 1 |
| DOWN na liście akwenów idzie w złą stronę | tak | 1 |
| zła liczba pozostałych rund | tak | 1 |
| czas uspokojenia nie trafia do podsumowania | tak | 1 |
| odczyt z zegarka bez oznaczenia ~ | tak | 1 |
| pominięta temperatura sauny zostaje z poprzedniej sauny | tak | 1 |
| BACK na temperaturze wody pomija także pytanie o akwen | tak | 1 |
| brak miejsca na trzycyfrowe tętno | tak | 1 |
| artefakty w odstępach nie są odrzucane | tak | 1 |
| zmienność liczona bez pierwiastka | tak | 1 |
| nasłuch uderzeń nie jest wyłączany | tak | 1 |
| niemożliwa wartość oddechu trafia do pliku | tak | 1 |
| Body Battery nie jest zapisywane przy fazie | tak | 1 |
| brak limitu rund psuje tryby pojedyncze | tak | 1 |
| drugi obieg w kolorze fazy zamiast zielonego | tak | 1 |
| pierścień nie robi się cały zielony po 2x celu | tak | 1 |
| zły kolor wykresu tętna | tak | 1 |
| wykres po zapełnieniu traci skalę czasu | tak | 1 |
| wiatr w m/s zamiast km/h | tak | 1 |
| podświetlenie nie gaśnie po alarmie | tak | 1 |
| ekran nie zapala się przy celu | tak | 1 |
| UP na pierwszej pozycji menu wychodzi poza listę | tak | 1 |
| złe tętno po 60 s w podsumowaniu | tak | 1 |
| okrążenia bez nazwy fazy | tak | 1 |
| dotyk znów działa jak przyciski (stara klasa bazowa) | tak | 1 |
| długie BACK wyprowadza z aplikacji | tak | 1 |
| przesunięcie palcem dostarczone jako sam klawisz BACK nie jest odrzucane | tak | 1 |
| przesunięcia działają także na zegarkach z przyciskami | tak | 1 |
| dotyk włączony na każdym zegarku (dowolna wartość przełącznika) | tak | 1 |
| przesunięcie w górę działa jak w dół | tak | 1 |
| przesunięcie w bok działa jak przesunięcie w dół | tak | 1 |
| przełącznik dotyku nie jest czytany przy starcie | tak | 1 |
| ekran testu przycisków podaje odwrotny stan dotyku | tak | 1 |
| przesunięcie przy czerwonym ostrzeżeniu odrzuca fazę | tak | 1 |
| zegarek dotykowy pokazuje podpowiedź z UP | tak | 1 |
| statystyki na zegarku dotykowym pokazują UP / DOWN | tak | 1 |
| BACK nie wycisza alarmu | tak | 1 |
| wyciszony alarm czasu dalej wibruje | tak | 1 |
| wyciszony alarm tętna dalej wibruje | tak | 1 |
| wyciszenie przechodzi na następną fazę | tak | 1 |
| sesja bez żadnej fazy kończy się podsumowaniem | tak | 1 |
| GPS szuka dalej po ostatniej fazie | tak | 1 |
| długie przytrzymanie BACK działa tylko, gdy zegarek dośle klawisz | tak | 1 |
| po odmowie zapisu nagranie zostaje otwarte | tak | 1 |
| próg BACK wraca do 15 ms (przesunięcie zmierzone jako 30 ms przechodzi) | tak | 1 |
| natychmiastowe wciśnięcie i puszczenie (przesunięcie palcem) przyjmowane jako BACK | tak | 1 |
| późniejsze przesunięcie korzysta z dawnego naciśnięcia BACK | tak | 1 |
| BACK nie wychodzi z ekranu startowego | tak | 1 |
| temperatura sauny znów co 5 stopni | tak | 1 |
| typ sauny wybrany przed sauną w sesji nie jest zapisywany | tak | 1 |
| typ sauny nie trafia do pliku | tak | 1 |
| okrążenie morsowania dziedziczy typ poprzedniej sauny | tak | 1 |
| ostatni typ sauny nie jest zapamiętywany | tak | 1 |
| przytrzymanie BACK nie odrzuca fazy | tak | 1 |
| dotknięcie ekranu działa jak START | tak | 1 |
| nagranie biegnie podczas pytania o samopoczucie | tak | 1 |
| wartości podsumowania ustawiane przy zatrzymanym nagraniu | tak | 1 |
| puste okrążenie na końcu aktywności łączonej | tak | 1 |
| temperatura wody nie trafia do pliku | tak | 1 |
| samopoczucie nie trafia do pliku | tak | 1 |
| stary rekord statystyk bez rekordu sauny psuje zapis | tak | 1 |
| pusty odczyt kasuje Body Battery | tak | 1 |
| START w czasie zapisu przepada | tak | 1 |
| faza po opóźnionym starcie liczona od startu, nie od naciśnięcia | tak | 1 |
| zapamiętany START uruchamia fazę drugi raz albo po zakończeniu sesji | tak | 1 |
| drugie pytanie o samopoczucie na końcu sesji z osobnymi aktywnościami | tak | 1 |
| ustawienie „Sesja zaczyna od” nie zmienia kolejności faz | tak | 1 |
| sesja bez limitu po 40 fazach wraca do kolejności sauna-woda | tak | 1 |
| ustawienie „Sesja zaczyna od” zapisywane jako liczba zamiast tak/nie | tak | 1 |
| ekran „gotowy” sesji znów ma tytuł „Sauna” | tak | 1 |
| sesja domyślnie zaczyna od morsowania | tak | 1 |
| pasek faz przy wielu rundach wychodzi na pierścień | tak | 1 |
| zamknięcie aplikacji zapisuje pustą aktywność, gdy każda faza była odrzucona | tak | 1 |
| po zamknięciu aplikacji w trakcie sesji aktywność nie ma rund, czasów ani samopoczucia | tak | 1 |
| drugie zamknięcie podsumowania zamyka także menu | tak | 1 |
| czas fazy od 100 minut nie mieści się na ekranie | tak | 1 |
| zegar 12-godzinny pokazuje 0:05 zamiast 12:05 | tak | 1 |
| ustawienie przysłane z telefonu jako tekst, który nie jest liczbą | tak | 1 |
| przełącznik z telefonu nie jest czytany jako 1 / 0 | tak | 1 |
| niemożliwa temperatura powietrza trafia do pliku | tak | 1 |
| brak wilgotności w pogodzie zapisany jako pole | tak | 1 |
| spóźnione tyknięcie odtwarza wszystkie zaległe wibracje | tak | 1 |
| ujemny czas pomiaru „60 s po wyjściu” | tak | 1 |
| sezony w statystykach w przypadkowej kolejności | tak | 1 |
| klucz, który nie jest rokiem, psuje listę sezonów | tak | 1 |
| zapamiętana wartość powyżej zakresu pytania | tak | 1 |
| zapamiętana wartość poniżej zakresu pytania | tak | 1 |
| słaba pozycja GPS liczona jako ustalona | tak | 1 |
| liczba rund ponad zakres pola aktywności | tak | 1 |
| ustawienie ponad 20 rund przysłane z telefonu | tak | 1 |
| aplikacja zabiera przycisk LIGHT | tak | 1 |
| Body Battery nieznane na starcie sesji kończy się błędem | tak | 1 |
| odrzucenie fazy w trybie pojedynczym nie wraca do menu | tak | 1 |
| odmowa podświetlenia zostawia licznik gaszenia | tak | 1 |
| puste dane o uderzeniach serca kończą się błędem | tak | 1 |
| statystyki narysowane przed zgłoszeniem ekranu kończą się błędem | tak | 1 |

## Układ na różnych ekranach

Ekrany rysowane są z poleceń rysowania wydanych przez kod aplikacji. Dla każdego napisu i każdej grafiki sprawdzane jest: czy mieści się w okrągłym ekranie (lub wewnątrz pierścienia postępu), czy nie nachodzi na inny napis ani na grafikę. Czcionka testowa jest nieco szersza niż w zegarkach Garmin, więc test jest ostrożny.

| Ekran | Model (przykład) | Ekranów | Kolizji |
|---|---|---|---|
| 218 px | Forerunner 255S | 32 | 0 |
| 240 px | fenix 7S | 32 | 0 |
| 260 px | Forerunner 255 / 955 | 32 | 0 |
| 280 px | fenix 7X / Enduro 2 | 32 | 0 |
| 360 px | Forerunner 265S | 32 | 0 |
| 390 px | Forerunner 165 | 32 | 0 |
| 416 px | Forerunner 265 | 32 | 0 |
| 454 px | Forerunner 965 | 32 | 0 |
| 466 px | największy obsługiwany ekran | 32 | 0 |
| 260 px | Forerunner 955, język angielski | 32 | 0 |
| 218 px | vívoactive 4S (dotykowy) | 32 | 0 |
| 390 px | vívoactive 5 (dotykowy), język angielski | 32 | 0 |
| 360 px | Venu 2S (dotykowy) | 32 | 0 |
| 454 px | Venu 3 (dotykowy), język angielski | 32 | 0 |
| 260 px | Legacy Hero / Saga 45 mm (dotykowy), język angielski | 32 | 0 |
| 416 px | D2 Air X10 (dotykowy) | 32 | 0 |

### Spójność

- Podpowiedź przycisku na dole: 16 ekranów na wysokości 87%, 7 ekranów na wysokości 80%, 1 ekranów na wysokości 60%. Druga pozycja to górny z dwóch wierszy tam, gdzie są dwie podpowiedzi (pytania i podsumowanie).
- Tytuły: 2 ekranów na 13%, 7 ekranów na 15%, 3 ekranów na 17%, 3 ekranów na 18%, 3 ekranów na 20% (menu 13%, ekrany informacyjne 15%, ekrany z pytaniem 20% - nad tytułem jest ikona).
- Paleta (ekran MIP): #00AAFF, #00FF00, #2A2E36, #555555, #55AAFF, #55FF55, #AAAAAA, #FF0000, #FF0055, #FFAA00, #FFFF00, #FFFFFF.

## Co obejmuje ten przebieg

- Trzy tryby, oba sposoby zapisu sesji, każdy przycisk i dotyk na każdym ekranie, własne menu i ustawienia.
- Pytania przed sesją z pomijaniem, odczyt temperatury z zegarka, zapamiętywanie ostatnich wartości.
- Pierścień z zielonym drugim obiegiem, wykres tętna w pięciu kolorach z kompresją po zapełnieniu, cztery ekrany danych.
- Zmienność tętna z odstępów między uderzeniami, oddech, stres, Body Battery; dwa źródła danych w ustalonej kolejności.
- Pogoda i nazwy faz w polach okrążenia, limity 32 bajtów i 16 pól na typ wiadomości.
- Alerty co do sekundy, podświetlenie przy celu i limicie, prowadzenie oddechu.
- Język polski i angielski, °C i °F, zegar 12/24 h, dziewięć rozmiarów ekranu, zegarki dotykowe i z pięcioma przyciskami, zegarki bez nowszych modułów, bez wibracji i bez tętna.
- Zamknięcie aplikacji przez zegarek w każdym miejscu sesji, ustawienia przysłane z telefonu w innym typie lub spoza zakresu, niepełne i niemożliwe dane pogody, puste dane czujników, spóźnione tyknięcia zegara, odmowa utworzenia pola aktywności lub włączenia podświetlenia.
- Kilkadziesiąt tysięcy losowych naciśnięć z kontrolą, czy nic nie zostaje włączone (nagrywanie, GPS, timer, czujniki, podświetlenie).

## Błędy znalezione przez testy w trakcie prac (wszystkie naprawione)

- Pola FIT sesji przekraczały limit 32 bajtów na wiadomość - błąd przy starcie morsowania.
- Blokada 3 s po zapisie działała tylko w obrębie jednej sesji - nagrywanie startowało 200 ms po poprzednim zapisie.
- Podmiana zwykłego ekranu na menu systemowe - zastąpiona własnymi ekranami.
- Napisy niemieszczące się w okrągłym ekranie, nachodzące wiersze tabel, tytuł ekranu wychodzący poza górę.
- Po dodaniu nowych danych aktywność przekroczyła budżet pól - przeliczony na nowo.
- Linia wykresu tętna stykała się z napisem celu po angielsku - wykres obniżony.
- Audyt 17.12.2026: pasek faz sesji przy 13–20 rundach rozszerzał się poza swoje miejsce na ekranach 218–280 px i nachodził na pierścień postępu (do 198 px przy limicie 122–156 px). Przy wielu rundach odstępy między fazami mają teraz 1 px i pasek zawsze mieści się w 56% szerokości ekranu.
- Audyt 17.12.2026: gdy zegarek zamykał aplikację w trakcie sesji zapisywanej jako jedna aktywność, aktywność nie dostawała liczby rund ani czasów w wodzie i saunie, a po odrzuceniu wszystkich faz zapisywała się pusta. Samopoczucie podane przed zamknięciem na ekranie podsumowania nie trafiało do aktywności.
- Audyt 17.12.2026: zamknięcie podsumowania wywołane dwa razy z rzędu zamykało dwa ekrany zamiast jednego (wykryte bezpośrednim wywołaniem w teście; nie wiadomo, czy zegarek potrafi dostarczyć dwa naciśnięcia do zamykanego ekranu).
- Audyt 17.12.2026: usunięty kod, który nie mógł się wykonać albo niczego nie zmieniał (kod źródłowy skrócił się z 4399 do 4216 wierszy): zapasowe rysowanie symboli i czcionki systemowe wyłączone stałą, zdublowane sprawdzenia tego, co sprawdza już funkcja wywołująca, dwie zmienne zapisywane i nigdy nieczytane, ograniczenia rozmiarów dla ekranów mniejszych niż 168–195 px (najmniejszy obsługiwany ma 218 px), pięć funkcji „pominięto pytanie”, które ustawiały pustą wartość na pustą. Wszystkie 512 ekranów testowych rysuje się po tych zmianach identycznie jak przed nimi.

## Błędy zgłoszone przez kompilator Garmina (naprawione)

- Uprawnienie ComplicationSubscriber jest nieprawidłowe dla aplikacji typu watch-app. Usunięte z manifestu razem z kodem, który z niego korzystał; stres, oddech i Body Battery pochodzą z monitora aktywności i historii czujników.

## Potwierdzone na zegarku

- Forerunner 955 (oprogramowanie 29.52), ekran testu przycisków, 08.12.2026: przycisk BACK zgłaszany jako wciśnięcie, puszczenie po ok. 185 ms i klawisz; przesunięcie palcem w prawo jako wciśnięcie i puszczenie w odstępie 2 ms, klawisz BACK, a potem zdarzenie dotyku. Pozostałe przesunięcia przychodzą tylko jako dotyk. Emulator ma ten wariant (`fr955`), a próg 40 ms w `Buttons.mc` jest sprawdzany dla przesunięć zmierzonych jako 0–39 ms.
- Kompilator Garmina (SDK 9.3.0), 11.12.2026: wersja 1.3.0 zbudowana dla symulatora vívoactive 4 i wyeksportowana dla wszystkich 133 wariantów 84 zegarków bez błędów. Ostrzeżenia z tego eksportu (brak polskiej wersji napisu `TouchUi`, rozmiar ikony na vívoactive 4, 4S i 5) zostały potem usunięte: przełącznik dotyku jest teraz zasobem JSON bez wersji językowych, a trzy modele mają własne ikony. Poprawiona wersja 1.3.0 została zbudowana i opublikowana w Connect IQ Store 11.12.2026.
- Kompilator Garmina (SDK 9.3.0), 17.12.2026: wersja 1.4.0 w stanie sprzed audytu z tego dnia wyeksportowana dla wszystkich 166 wariantów 103 zegarków bez błędów. Kompilator przyjął wszystkie 19 nowych modeli i ikony Legacy. Zgłosił ostrzeżenia o rozmiarze ikony startowej dla 12 modeli; każdy z nich dostał potem ikonę w żądanym rozmiarze (38, 56, 60, 61 lub 70 px).
- Kompilator Garmina (SDK 9.3.0), wersja 1.4.0 po audycie (z poprawkami, bez usuniętego zbędnego kodu, z 12 nowymi ikonami): według autora eksport przeszedł bez ostrzeżeń i błędów, a wersja została opublikowana w Connect IQ Store (potwierdzenie z 18.12.2026).

## Czego ten test nie obejmuje

- Kompilacji prawdziwym kompilatorem Garmina. Interpreter akceptuje ten sam zapis, ale kompilator może zgłosić ostrzeżenia lub błędy, których tu nie widać.
- Zachowania prawdziwego oprogramowania zegarka: dokładnych czcionek, menu systemowych, szybkości zapisu pliku, pomiaru tętna w zimnej wodzie.
- Części nazw API nie ma w kodzie referencyjnym, z którym je porównuję: :ActivityMonitor, :ActivityRecording, :SensorHistory, :UserProfile, :Weather, :backlight, :currentHeartRate, :enabled, :getBodyBatteryHistory, :getCurrentConditions, :getHeartRateZones, :getStressHistory, :getTemperatureHistory, :heartBeatIntervals, :heartRate, :heartRateData, :icoBoth, :icoCold, :icoSauna, :icoSettings, :icoStats, :mesgType, :name, :order, :period, :registerSensorDataListener, :requiresBurnInProtection, :respirationRate, :setAntiAlias, :sport, :stressScore, :subSport, :temperature, :units, :unregisterSensorDataListener, :vibrate, ARC_CLOCKWISE, ARC_COUNTER_CLOCKWISE, Activity, ActivityMonitor, ActivityRecording, AppBase, Application, Attention, Boolean, COLOR_BLACK, COLOR_DK_GRAY, COLOR_GREEN, COLOR_LT_GRAY, COLOR_RED, COLOR_TRANSPARENT, COLOR_WHITE, DATA_TYPE_SINT8, DATA_TYPE_STRING, DATA_TYPE_UINT16, DATA_TYPE_UINT8, Dictionary, Double, FIcoL, FIcoM, FIcoS, FIcoXS, FMed, FNumL, FNumM, FNumS, FORMAT_SHORT, FRow, FSmall, FTiny, FXt, FitContributor, Float, Fonts, Graphics, Gregorian, HR_ZONE_SPORT_GENERIC, InputDelegate, JsonData, KEY_CLOCK, KEY_DOWN, KEY_ENTER, KEY_ESC, KEY_MENU, KEY_START, KEY_UP, LOCATION_CONTINUOUS, LOCATION_DISABLE, Lang, Long, MESG_TYPE_LAP, MESG_TYPE_RECORD, MESG_TYPE_SESSION, Math, Number, ORDER_NEWEST_FIRST, Position, Properties, QUALITY_USABLE, SENSOR_HEARTRATE, SLIDE_DOWN, SLIDE_LEFT, SLIDE_RIGHT, SLIDE_UP, SPORT_GENERIC, SUB_SPORT_GENERIC, SWIPE_DOWN, SWIPE_UP, Sensor, SensorHistory, Storage, String, Strings, System, TEXT_JUSTIFY_CENTER, TEXT_JUSTIFY_LEFT, TEXT_JUSTIFY_RIGHT, TEXT_JUSTIFY_VCENTER, Time, Timer, TouchUi, UNIT_STATUTE, UserProfile, VibeProfile, View, WatchUi, Weather, accuracy, add, addAll, addLap, backlight, clear, cos, createField, createSession, currentHeartRate, data, drawArc, drawCircle, drawLine, drawText, enableLocationEvents, equals, feelsLikeTemperature, fillCircle, fillPolygon, fillRectangle, fillRoundedRectangle, format, getActivityInfo, getBodyBatteryHistory, getClockTime, getCurrentConditions, getDeviceSettings, getDirection, getFontHeight, getHeartRateZones, getHeight, getInfo, getKey, getStressHistory, getTemperatureHistory, getTextWidthInPixels, getTimer, getValue, getWidth, heartBeatIntervals, heartRate, heartRateData, hour, info, invoke, is24Hour, isRecording, length, loadResource, min, month, popView, pushView, registerSensorDataListener, relativeHumidity, requestUpdate, requiresBurnInProtection, respirationRate, round, setAntiAlias, setColor, setData, setEnabledSensors, setPenWidth, setValue, sin, size, slice, sqrt, start, stop, stressScore, substring, switchToView, temperature, temperatureUnits, toFloat, toNumber, toRadians, toString, toUpper, toUtf8Array, unregisterSensorDataListener, vibrate, windSpeed, year. Większość potwierdziłem w dokumentacji Garmina; pozostałe są standardowe, ale ostatecznie zweryfikuje je kompilator.
- Wyglądu w Garmin Connect (nazwy i kolejność własnych pól, typ aktywności).
- Dwudziestu zegarków dotykowych (vívoactive, Venu, D2 Air, Legacy, Approach S50) na prawdziwym sprzęcie. Obsługa przesunięciem palca jest sprawdzona tylko w emulatorze. Nie wiadomo, jak te zegarki zgłaszają aplikacji przesunięcie w prawo (jako dotyk, czy także jako klawisz BACK); w najgorszym razie zadziała ono jak BACK. Nie wiadomo też, jak zgłaszają długie przytrzymanie dolnego przycisku: aplikacja rozpoznaje je w chwili puszczenia przycisku, więc potrzebuje tylko zdarzeń „wciśnięty” i „puszczony”, ale jeśli zegarek ich nie wysyła, fazy nie da się tam odrzucić przytrzymaniem. Niepotwierdzone jest też, czy aplikacja mieści się w limicie pamięci tych modeli, bo nie ma tu ich plików z SDK.

Pierwszym krokiem po stronie użytkownika pozostaje symulator Connect IQ (README, krok 7).
