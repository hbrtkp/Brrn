# Raport z testów aplikacji Brrn 1.6.2

Raport generuje się automatycznie przy każdym pakowaniu projektu. Opisuje stan kodu z tej paczki.

## Jak testowane

Testy opisane niżej nie używają kompilatora Garmina ani zegarka (kompilację i próby na zegarku wykonuje autor osobno). Prawdziwe pliki `source/*.mc` wykonuje interpreter Monkey C z podstawionym zegarkiem (folder `testy/`): przyciski, dotyk, timer, tętno, GPS, zapis aktywności FIT, pamięć ustawień i ekran. Interpreter jest surowy: nieznana nazwa, zła liczba argumentów, `null` w obliczeniach, wyjście poza tablicę, błędny typ pola FIT czy przekroczenie limitu 32 bajtów na pola kończą test błędem.

## Wynik

- **Scenariusze funkcjonalne:** 45, sprawdzeń 4034, nieudanych 0.
- **Test mutacyjny:** 229 z 229 celowo wprowadzonych błędów wykrytych.
- **Pokrycie kodu:** testy wykonują 2202 z 2204 instrukcji kodu aplikacji, a z 742 warunków 733 sprawdzają w obie strony. Pozostałe (2 instrukcje, 9 warunków) są zostawione celowo i wymienione niżej. Niewyjaśnionych: 0.
- **Martwy kod i zasoby:** 0 nieużywanych funkcji, stałych, zmiennych, importów, napisów, czcionek i ustawień; napisy są kompletne w obu językach, pola aktywności zgodne z kodem.
- **Nazwy API Garmina:** nie są sprawdzane automatycznie. Dawna kontrola porównywała je z kodem wzorcowym, którego w środowisku testowym już nie ma; została usunięta w 1.6.2. Nazwy weryfikuje kompilator Garmina.
- **Układ ekranów:** 1024 wyrenderowanych ekranów w 32 konfiguracjach, kolizji na wspieranych rozmiarach: 0.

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
| 4f. Pierścień po celu, wykres tętna, metryki zegarka, pogoda, podświetlenie | 47 | 0 |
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
| 4zc. Wersja 1.5.0: temperatura w nazwie aktywności (ustawienie), sesje przekazywane do Naawyki na telefonie | 87 | 0 |
| 4zd. Wersja 1.6.0: ustawienie „Duży tekst” – większe pismo na każdym ekranie, układ dopasowany, zwykły rozmiar bez zmian | 198 | 0 |
| 4ze. Wersja 1.6.0: oddech szacowany z odstępów między uderzeniami serca, gdy zegarek go nie podaje | 48 | 0 |
| 4zf. Połączenie z telefonem: rozmowa z odbiornikiem krok po kroku, odpowiedź na prośbę bez sesji, stan połączenia na ekranie testu przycisków; numer wersji | 38 | 0 |
| 4zg. Wersja 1.6.2 (audyt): nieudany zapis widać na ekranie, START tuż po starcie fazy, Fahrenheit, długie czasy, wartości z telefonu, wibracja celu | 129 | 0 |
| 5. Przerwanie sesji: BACK x2, wygaśnięcie ostrzeżenia, anulowanie | 41 | 0 |
| 6. Alerty: interwał, cel, limit czasu, oddech, limit tętna | 11 | 0 |
| 7. Strony danych UP/DOWN, kropki, godzina | 13 | 0 |
| 8. Menu i ustawienia na zegarku: każda opcja, pełne koło wartości | 96 | 0 |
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

Do kopii kodu wprowadzany jest jeden celowy błąd, po czym uruchamiany jest cały zestaw. Błąd jest „wykryty”, jeśli choć jedno sprawdzenie się nie powiedzie; przebieg kończy się na pierwszym takim sprawdzeniu, stąd „1” w ostatniej kolumnie. Najpierw uruchamiany jest scenariusz, który wykrył ten błąd poprzednio, a dopiero gdy on nie wystarczy – cały zestaw.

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
| temperatura w nazwie mimo wyłączonego ustawienia | tak | 1 |
| pominięta temperatura w nazwie kończy się błędem | tak | 1 |
| sesja w jednej aktywności nazwana temperaturą wody | tak | 1 |
| początek wpisu dla telefonu liczony od końca fazy | tak | 1 |
| początek wpisu dla telefonu z ostatniej fazy zamiast z pierwszej | tak | 1 |
| samopoczucie faz nie trafia do wpisu dla telefonu | tak | 1 |
| zamienione temperatury we wpisach dla telefonu | tak | 1 |
| wpis dla telefonu także dla rodzaju fazy, którego nie było | tak | 1 |
| sesja nie jest wysyłana do telefonu zaraz po zakończeniu | tak | 1 |
| kolejka wpisów dla telefonu rośnie bez limitu | tak | 1 |
| stare wpisy dla telefonu nigdy nie wygasają | tak | 1 |
| wysyłka mimo braku połączenia z telefonem | tak | 1 |
| pusta wiadomość do telefonu przy każdym starcie i po każdej sesji | tak | 1 |
| potwierdzenie od obcej aplikacji usuwa wpisy | tak | 1 |
| potwierdzenie usuwa nie te wpisy | tak | 1 |
| prośba telefonu o wysyłkę jest ignorowana | tak | 1 |
| pominięta temperatura wysyłana jako pusta wartość | tak | 1 |
| śmieci w pamięci zamiast kolejki kończą się błędem | tak | 1 |
| niepełny wpis w kolejce kończy się błędem | tak | 1 |
| czekające wpisy nie są wysyłane przy starcie aplikacji | tak | 1 |
| brak ustawienia temperatury w nazwie w menu zegarka | tak | 1 |
| ustawienie „Duży tekst” niczego nie zmienia | tak | 1 |
| po przełączeniu rozmiaru zostają kroje poprzedniego rozmiaru | tak | 1 |
| dodatkowy krój listy zostaje w pamięci po wyłączeniu dużego tekstu | tak | 1 |
| duży tekst: podpowiedzi zwykłym krojem | tak | 1 |
| duży tekst w układzie zwykłego rozmiaru | tak | 1 |
| zmiana ustawienia w telefonie nie zmienia rozmiaru tekstu | tak | 1 |
| po zmianie ustawień w telefonie ekran nie jest odświeżany | tak | 1 |
| aplikacja startuje w zwykłym rozmiarze mimo włączonego dużego tekstu | tak | 1 |
| duży tekst włączony na zegarku działa dopiero po ponownym uruchomieniu | tak | 1 |
| brak ustawienia „Duży tekst” w menu zegarka | tak | 1 |
| duży tekst: długa nazwa ustawienia wchodzi na strzałki | tak | 1 |
| lista bez strzałek po bokach | tak | 1 |
| duży tekst: długie słowo na liście mniejsze niż w zwykłym rozmiarze | tak | 1 |
| duży tekst: najdłuższe słowo listy sięga krawędzi ekranu | tak | 1 |
| duży tekst: strzałka pod szerokim tytułem pytania prawie go dotyka | tak | 1 |
| duży tekst: długa temperatura wychodzi poza pierścień | tak | 1 |
| duży tekst: tętno i temperatura zawsze cieńszym krojem | tak | 1 |
| duży tekst: ostrzeżenie po BACK nachodzi na wykres tętna | tak | 1 |
| duży tekst: podpowiedź odrzucenia fazy dla złego rodzaju zegarka | tak | 1 |
| duży tekst: słowo „następnie” nachodzi na sąsiednie linie przejścia | tak | 1 |
| duży tekst: pięć wierszy strony czasu nie mieści się | tak | 1 |
| duży tekst: długa podpowiedź wchodzi na tętno | tak | 1 |
| wyłączony cel sesji pokazany jako 0:00 | tak | 1 |
| linia „po wyjściu” niemal dotyka słowa „następnie” | tak | 1 |
| duży tekst: pierścień odliczania zabiera miejsce wierszom podsumowania | tak | 1 |
| duży tekst: nie widać, ile zostało do pomiaru tętna po 60 s | tak | 1 |
| duży tekst: etykieta temperatur nachodzi na wartości | tak | 1 |
| duży tekst: krótkie podsumowanie rozciągnięte na cały ekran | tak | 1 |
| duży tekst: siedem wierszy podsumowania wchodzi na podpowiedzi | tak | 1 |
| duży tekst: ostatni wiersz statystyk nachodzi na podpowiedź | tak | 1 |
| duży tekst: linie testu przycisków wychodzą poza ekran | tak | 1 |
| oddech: zgubione i podwojone uderzenia serca brane do obliczeń | tak | 1 |
| oddech: po trwałej zmianie tętna odrzucane są wszystkie uderzenia | tak | 1 |
| oddech: wynik mimo wielu zakłóconych uderzeń | tak | 1 |
| oddech: wynik bez widocznej fali oddechu | tak | 1 |
| oddech: szum liczony jako oddechy | tak | 1 |
| oddech: wynik z jednej fali | tak | 1 |
| oddech: co drugie dłuższe uderzenie serca brane za oddech | tak | 1 |
| oddech: nieregularne tętno daje wynik | tak | 1 |
| oddech: wynik poza zakresem 5–40 na minutę | tak | 1 |
| oddech: wolna fala ciśnienia krwi brana za oddech | tak | 1 |
| oddech: wynik po kilku sekundach | tak | 1 |
| oddech: lista uderzeń rośnie bez końca | tak | 1 |
| oddech: uderzenia serca nie trafiają do obliczeń | tak | 1 |
| oddech: stara wartość zostaje po utracie tętna | tak | 1 |
| oddech: szacunek znika po 10 s mimo napływających uderzeń | tak | 1 |
| oddech: zero z zegarka traktowane jak wartość | tak | 1 |
| oddech: szacunek zamiast wartości podanej przez zegarek | tak | 1 |
| oddech: brak wartości oznaczony jako szacunek | tak | 1 |
| oddech: szacunek bez znaku ~ | tak | 1 |
| telefon: brak odpowiedzi na prośbę, gdy nic nie czeka | tak | 1 |
| telefon: pusta wiadomość przy każdym starcie aplikacji | tak | 1 |
| stan połączenia: udana wysyłka pokazana jako nieudana | tak | 1 |
| stan połączenia: nieudana wysyłka pokazana jako udana | tak | 1 |
| stan połączenia: wynik poprzedniej wysyłki pokazany przy nowej | tak | 1 |
| stan połączenia: brak godziny odpowiedzi aplikacji z telefonu | tak | 1 |
| stan połączenia: brak godziny wysyłki | tak | 1 |
| test przycisków bez stanu połączenia z telefonem | tak | 1 |
| START tuż po starcie fazy kończy ją (0:00) | tak | 1 |
| blokada START liczona od chwili zapamiętanego naciśnięcia, nie od pojawienia się fazy | tak | 1 |
| brak blokady START na początku fazy | tak | 1 |
| nieudany zapis nie jest liczony | tak | 1 |
| po nieudanym zapisie aplikacja wraca do menu bez komunikatu | tak | 1 |
| podsumowanie pokazuje „Zapisano” mimo nieudanego zapisu | tak | 1 |
| „Nie zapisano” szarym zamiast czerwonym | tak | 1 |
| nieudany zapis bez wibracji | tak | 1 |
| ostrzeżenie o odrzuceniu w podsumowaniu nie wygasa | tak | 1 |
| okno potwierdzenia BACK 4 s zamiast 3 s | tak | 1 |
| wibracja celu powtarza się co sekundę | tak | 1 |
| wibracja celu przepada przy spóźnionym tyknięciu | tak | 1 |
| wibracja celu tylko w pierwszej fazie sesji | tak | 1 |
| alarm tętna poniżej 90 alarmuje bez przerwy | tak | 1 |
| alarm tętna 90 traktowany jak wyłączony | tak | 1 |
| menu pokazuje alarm tętna, który nie działa | tak | 1 |
| alarm tętna: wybór wartości 5–85 | tak | 1 |
| alarm tętna: przeskok w złą stronę | tak | 1 |
| alarm tętna z telefonu poniżej 90 otwiera wybór na tej wartości | tak | 1 |
| cel 90 s z telefonu pokazany jako 1 min | tak | 1 |
| cel 20 s z telefonu pokazany jako wyłączony | tak | 1 |
| wartość z telefonu spoza listy otwiera listę na „Wył.” | tak | 1 |
| lista ustawień: zła najbliższa pozycja | tak | 1 |
| długie czasy dalej w minutach | tak | 1 |
| długie czasy: sekundy zamiast minut | tak | 1 |
| czas w saunie w statystykach w minutach | tak | 1 |
| suma sauny w podsumowaniu w minutach | tak | 1 |
| temperatura w °F pokazywana po przeliczeniu z °C | tak | 1 |
| wpisane °F pokazywane po przełączeniu zegarka na °C | tak | 1 |
| wpisana temperatura wody w °F nie jest pamiętana | tak | 1 |
| wpisana temperatura sauny w °F nie jest pamiętana | tak | 1 |
| następne pytanie nie podpowiada wpisanej wartości °F | tak | 1 |
| stara wartość °F wraca po sesji w °C | tak | 1 |
| pominięta temperatura sauny: zostaje wpisana wartość °F | tak | 1 |
| nazwa aktywności w °F po przeliczeniu z °C | tak | 1 |
| pusta najnowsza próbka historii zasłania starsze | tak | 1 |
| historia czujnika przeglądana bez ograniczenia | tak | 1 |
| „BACK: pomiń” ciemnoszarym | tak | 1 |
| podpowiedź sezonów ciemnoszarym | tak | 1 |
| pozycja na liście ciemnoszarym | tak | 1 |
| „nie liczy się” ciemnoszarym | tak | 1 |
| numer wersji ciemnoszarym | tak | 1 |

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
| 218 px | Forerunner 255S, duży tekst | 32 | 0 |
| 240 px | fenix 7S, duży tekst | 32 | 0 |
| 260 px | Forerunner 255 / 955, duży tekst | 32 | 0 |
| 280 px | fenix 7X / Enduro 2, duży tekst | 32 | 0 |
| 360 px | Forerunner 265S, duży tekst | 32 | 0 |
| 390 px | Forerunner 165, duży tekst | 32 | 0 |
| 416 px | Forerunner 265, duży tekst | 32 | 0 |
| 454 px | Forerunner 965, duży tekst | 32 | 0 |
| 466 px | największy obsługiwany ekran, duży tekst | 32 | 0 |
| 260 px | Forerunner 955, język angielski, duży tekst | 32 | 0 |
| 218 px | vívoactive 4S (dotykowy), duży tekst | 32 | 0 |
| 390 px | vívoactive 5 (dotykowy), język angielski, duży tekst | 32 | 0 |
| 360 px | Venu 2S (dotykowy), duży tekst | 32 | 0 |
| 454 px | Venu 3 (dotykowy), język angielski, duży tekst | 32 | 0 |
| 260 px | Legacy Hero / Saga 45 mm (dotykowy), język angielski, duży tekst | 32 | 0 |
| 416 px | D2 Air X10 (dotykowy), duży tekst | 32 | 0 |

### Przegląd skrajnych stanów ekranów

Osobny przebieg (`stress.js`, `stress_check.py`) prowadzi aplikację przez każdy ekran w najbardziej wypełnionym stanie: wszystkie pozycje menu i wszystkie 14 ustawień z każdą wartością, wszystkie akweny, typy sauny i odpowiedzi o samopoczuciu, temperatury od -2°C do 130°C (także w °F i odczyt z zegarka ze znakiem „~”), tętno 188, stoper powyżej 100 i 280 minut, cel 180:00 przekroczony o 100 minut, runda 20 / 20 i sesja bez limitu, alarmy, prowadzenie oddechu, pierwsze BACK w fazie i w przejściu, wszystkie warianty przejścia i podsumowania (w tym największe liczby: 20 x 3600:00) oraz statystyki z dwoma sezonami. Reguły te same co wyżej, a dodatkowo: żaden napis nie może być bliżej niż 1,5 px (na ekranie 260 px, proporcjonalnie na innych) od napisu lub grafiki nad nim albo pod nim.

| Grupa | Konfiguracji (rozmiar ekranu × język) | Ekranów | Problemów |
|---|---|---|---|
| zwykły tekst, zegarki z przyciskami | 18 | 5202 | 0 |
| zwykły tekst, zegarki dotykowe | 12 | 3468 | 0 |
| zwykły tekst, °F | 6 | 1734 | 0 |
| duży tekst, zegarki z przyciskami | 18 | 5202 | 0 |
| duży tekst, zegarki dotykowe | 12 | 3468 | 0 |
| duży tekst, °F | 6 | 1734 | 0 |
| **razem** | **72** | **20808** | **0** |

Rozmiary: 218, 240, 260, 280, 360, 390, 416, 454 i 466 px, po polsku i po angielsku; zegarki dotykowe: vívoactive 4S (218), Legacy (260), Venu 2S (360), vívoactive 5 (390), D2 Air X10 (416), Venu 3 (454); °F: 218, 260 i 454 px.

## Oddech szacowany z odstępów między uderzeniami serca

Obliczenie (`source/Breath.mc`) zostało najpierw napisane jako wzorzec w Pythonie i ocenione na zmyślonych seriach uderzeń serca: tętno 50–140, oddech 6–22 na minutę, fala oddechu 5–40 ms, szum 2–9 ms, powolna zmiana tętna, 1% zgubionych lub podwojonych uderzeń. Prawdziwych nagrań z zegarka tu nie było.

| Dane | Serii | Podano wynik | Wynik |
|---|---|---|---|
| z falą oddechu | 2214 | 1432 (64%) | największy błąd 1 oddech na minutę; błędów powyżej 2: 0 |
| głęboki wolny oddech 5–7 na minutę (fala 40–90 ms) | 162 | 156 | wszystkie podane z błędem najwyżej 1 |
| sam szum, bez fali oddechu | 960 | 5 (0.5%) | fałszywy wynik |
| co czwarte uderzenie zakłócone | 200 | 0 | brak wyniku, jak ma być |
| wolna fala ciśnienia krwi 20 ms silniejsza od fali oddechu 6–15 ms | 288 | 180 | prawidłowy w 158, błędne „około 6” w 22 (7%), w pozostałych brak wyniku |

Kod zegarka daje te same odpowiedzi co wzorzec na 260 seriach zapisanych w `testy/breath_cases.json` (scenariusz 4ze), w tym na 193 seriach, dla których prawidłową odpowiedzią jest brak wyniku. Ograniczenia metody: wynik pojawia się dopiero po 25 s danych, zakres to 5–40 oddechów na minutę, przy mniej niż 2,2 uderzenia serca na oddech wyniku nie ma, a silna wolna fala ciśnienia krwi bywa wzięta za wolny oddech (ostatni wiersz tabeli).

## Przekazywanie sesji na telefon: przejście listy kontrolnej

Lista kontrolna z 23.12.2026 (strona telefonu) została przejrzana punkt po punkcie na kodzie `manifest.xml` i `source/Link.mc`.

| Punkt | Stan w kodzie |
|---|---|
| identyfikator aplikacji w manifeście | `29dcc6eb411246f799fcd1cab034824b`, zgodny |
| uprawnienie „Communications”, typ `watch-app` | są |
| rejestracja odbioru przy starcie, z osłoną `has` | `PhoneLink.start()` wywoływane z `onStart`; odmowa zegarka nie przerywa startu |
| obiekt odbiorczy trzymany w polu aplikacji | pole `link` klasy aplikacji |
| treść z `msg.data`, sprawdzenie typu, klucze tekstowe, porównanie przez `equals` | tak; wiadomość o innym kształcie jest pomijana |
| kolejność: usunięcie potwierdzonych, zapis, wysyłka na `sync` | tak; `sync` liczy się przy każdej wartości |
| wysyłka przez `transmit(słownik, null, listener)` | tak; `listener` dziedziczy po `ConnectionListener` |
| kształt wiadomości, typy, brak `null` | zgodny; `temp` i `feeling` są pomijane, gdy ich nie ma |
| wpis znika dopiero po `ack` | tak; `onComplete` tylko zapisuje wynik do wiersza stanu |
| wysyłka pomijana bez telefonu, błąd niczego nie przerywa | tak |
| trzy miejsca wysyłki: start, zapis sesji, `sync` | tak |
| wpis przy zapisie w każdym trybie i przy obu sposobach zapisu sesji | tak; także przy zamknięciu aplikacji w trakcie sesji, jeśli coś zostało zapisane |
| kolejka w pamięci trwałej, limit 20 wpisów i 30 dni | tak; limit działa przy dodawaniu i zostawia najnowsze |
| wiersz diagnostyczny na zegarku | dodany w 1.6.0: trzy linie na ekranie testu przycisków |
| odpowiedź na `sync` przy pustej kolejce | dodana w 1.6.0: pusta lista |

W kodzie nie znalazłem żadnej niezgodności z listą. Scenariusz 4zf odtwarza odbiornik według wspólnego opisu (prośba przy starcie, kontrola kształtu wpisów, potwierdzenie tylko przy wybranym nawyku) i prowadzi z nim rozmowę we wszystkich trybach. Nie zastępuje to próby na telefonie.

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
- Wersja 1.6.0, przegląd skrajnych stanów, zwykły tekst (stan opublikowany w 1.5.0): po angielsku podpowiedź „UP / DOWN: other seasons” na ekranie statystyk z więcej niż jednym sezonem nachodziła o 2 px na ostatni wiersz na ekranach 218, 240, 280 i 454 px, a po polsku na 240 i 280 px zostawało od niego 0,5 px. Podpowiedź jest teraz krótsza („UP / DOWN: sezony”).
- Wersja 1.6.0, przegląd skrajnych stanów, zwykły tekst: na ekranie przejścia linia „po wyjściu 0:59” była 1,1 px nad słowem „następnie” (11 konfiguracji po polsku, 240 px po angielsku). Linia jest teraz o 1% wysokości ekranu wyżej.
- Wersja 1.6.0: ekran „gotowy” sesji pokazywał „Sauna  0:00” lub „Mors  0:00”, gdy cel był wyłączony. Teraz pokazuje samą nazwę.
- Wersja 1.6.0: README opisywało przełącznik `USE_CUSTOM_FONTS`, usunięty z kodu w audycie 17.12.2026. Wzmianka usunięta; kontrola dokumentacji sprawdza teraz, czy stałe wymienione w README istnieją w kodzie.
- Wersja 1.6.0, duży tekst, znalezione w trakcie pracy przez przegląd skrajnych stanów i naprawione przed wydaniem: ostrzeżenie po BACK i podpowiedź statystyk szersze niż ekran, wiersze podsumowania nachodzące na siebie w czasie odliczania z pierścieniem, etykieta „Woda / sauna” nachodząca na temperatury, najdłuższe słowo listy („osobne aktywności”) sięgające krawędzi ekranu, temperatura „~100°F” wychodząca 0,6 px poza pierścień, podpowiedź „start za chwilę...” 0,6 px od tętna na ekranie 218 px, strzałka 1,2 px pod szerokim tytułem pytania na ekranie 218 px, nazwa ustawienia dochodząca do strzałek po bokach, linie testu przycisków szersze niż ekran.

## Audyt wersji 1.6.0 (23–24.12.2026)

Pełny przegląd kodu, ekranów i testów według listy kontrolnej autora dał 32 uwagi: żadnej klasy P0, jedną P1, osiem P2 i 23 drobne. Żadnej z nich nie wykrył wcześniej ten zestaw testów: nie były to awarie, tylko zachowania zgodne z kodem, a niezgodne z potrzebą. Scenariusz 4zg sprawdza każdą poprawkę, a test mutacyjny dostał 42 nowe błędy.

Naprawione w 1.6.2:

- P1: odmowa zapisu aktywności przez zegarek kończyła się powrotem do menu bez informacji (sprawdzone z wymuszoną odmową; nie wiadomo, czy zegarek kiedykolwiek odmawia). Teraz podsumowanie zostaje z czerwonym „Nie zapisano: N” i wibracją alarmu.
- P2: drugi START tuż po starcie fazy kończył ją z czasem 0:00; w sesji zapisywał pustą aktywność i zużywał rundę. START jest ignorowany przez pierwsze 2 s fazy.
- P2: temperatura wpisana w °F wracała zmieniona o 1 °F dla 26 z 59 wartości wody i 67 z 151 wartości sauny. Wartość wpisana jest teraz pamiętana obok całych °C.
- P2: czasy sezonu były pokazywane w minutach („7200:00”). Od 100 minut są w godzinach („120:00 h”).
- P2: pięć tekstów (m.in. „BACK: pomiń”, „UP / DOWN: sezony”) było rysowanych ciemnoszarym kolorem o kontraście 2,8:1. Są jasnoszare.
- P2: ostrzeżenie przed odrzuceniem nagrania w podsumowaniu („BACK ponownie!”) nie nazywało skutku i trwało 4 s, inaczej niż ostrzeżenie w sesji. Teraz „BACK: odrzuć!”, 3 s (dłuższy tekst „BACK ponownie: odrzuć” nie mieścił się w dolnej linii okrągłego ekranu).
- P2: numer wersji w plikach (1.6.0) różnił się od numeru w sklepie (1.6.1), a dzienniki zmian opisywały 1.5.0 i 1.6.0 jako wydane ze swoimi funkcjami. Numer wyrównany, sprostowanie dopisane.
- P2: nic nie sprawdzało, jaki kod trafia do sklepu. Dopisana lista kontrolna w INSTALACJA.md.
- P3: wibracja celu przepadała, gdy tyknięcie zegara spóźniło się o ponad 5 s nad sekundą celu; alarm tętna ustawiony z telefonu poniżej 90 alarmował bez przerwy; wartość z telefonu spoza listy zegarka po otwarciu ustawienia stawała się „Wył.”; z historii czujnika brana była tylko najnowsza próbka, także pusta; kontrola nazw API w pakowaniu nie działała.

Nie zmienione:

- P2 (podejrzenie): szacowanie oddechu liczy się w jednym wywołaniu zegara (około 1250 obiegów pętli i 750 wywołań sinusa i cosinusa co 5 s). Nie wiadomo, czy mieści się w czasie, który zegarek daje jednemu wywołaniu; wymaga sprawdzenia na zegarku.
- Uwagi o wyglądzie i tekstach, które czekają na decyzję autora: kolor podpowiedzi START (trzy różne), wysokość i kolor tytułów, „bpm” i „/min”, dwa wiersze „Sauna” w podsumowaniu sauny, „ALARM!” bez przyczyny, zegar 12-godzinny bez AM/PM, drobne różnice tekstów.
- Świadome wybory i sprawy wymagające zmian poza zegarkiem: pytań przed sesją nie można anulować (BACK pomija), GPS włączony przez całe przejście przed wodą, oddech oszacowany zapisywany w tym samym polu co zmierzony, tętno po 60 s tylko na ekranie, nadawca wiadomości z telefonu rozpoznawany po nazwie, błędy zapisu do pamięci zegarka bez komunikatu, teksty ładowane z zasobów przy każdym rysowaniu, sprawdzanie typów w kompilatorze wyłączone.
- Podejrzenia do sprawdzenia na zegarku: kolor korpusu termometru w logo na ekranie MIP, zachowanie przycisku BACK przytrzymanego w chwili zmiany ekranu.

## Błędy zgłoszone przez kompilator Garmina (naprawione)

- Uprawnienie ComplicationSubscriber jest nieprawidłowe dla aplikacji typu watch-app. Usunięte z manifestu razem z kodem, który z niego korzystał; stres, oddech i Body Battery pochodzą z monitora aktywności i historii czujników.

## Potwierdzone na zegarku

- Forerunner 955 (oprogramowanie 29.52), ekran testu przycisków, 08.12.2026: przycisk BACK zgłaszany jako wciśnięcie, puszczenie po ok. 185 ms i klawisz; przesunięcie palcem w prawo jako wciśnięcie i puszczenie w odstępie 2 ms, klawisz BACK, a potem zdarzenie dotyku. Pozostałe przesunięcia przychodzą tylko jako dotyk. Emulator ma ten wariant (`fr955`), a próg 40 ms w `Buttons.mc` jest sprawdzany dla przesunięć zmierzonych jako 0–39 ms.
- Kompilator Garmina (SDK 9.3.0), 11.12.2026: wersja 1.3.0 zbudowana dla symulatora vívoactive 4 i wyeksportowana dla wszystkich 133 wariantów 84 zegarków bez błędów. Ostrzeżenia z tego eksportu (brak polskiej wersji napisu `TouchUi`, rozmiar ikony na vívoactive 4, 4S i 5) zostały potem usunięte: przełącznik dotyku jest teraz zasobem JSON bez wersji językowych, a trzy modele mają własne ikony. Poprawiona wersja 1.3.0 została zbudowana i opublikowana w Connect IQ Store 11.12.2026.
- Kompilator Garmina (SDK 9.3.0), 17.12.2026: wersja 1.4.0 w stanie sprzed audytu z tego dnia wyeksportowana dla wszystkich 166 wariantów 103 zegarków bez błędów. Kompilator przyjął wszystkie 19 nowych modeli i ikony Legacy. Zgłosił ostrzeżenia o rozmiarze ikony startowej dla 12 modeli; każdy z nich dostał potem ikonę w żądanym rozmiarze (38, 56, 60, 61 lub 70 px).
- Kompilator Garmina (SDK 9.3.0), wersja 1.4.0 po audycie (z poprawkami, bez usuniętego zbędnego kodu, z 12 nowymi ikonami): według autora eksport przeszedł bez ostrzeżeń i błędów, a wersja została opublikowana w Connect IQ Store (potwierdzenie z 18.12.2026).
- Wersje sklepowe 1.5.0 (20–22.12.2026) i 1.6.0 (23.12.2026): według autora (informacja z 23.12.2026) zostały przez pomyłkę zbudowane ze źródeł 1.4.0. Kod 1.5.0 i 1.6.0 nie był więc wtedy ani kompilowany, ani uruchamiany na zegarku, choć wcześniejsze wydania tego raportu podawały 1.5.0 jako opublikowaną.
- Kod wersji 1.6.0 (duży tekst, 45 nowych par plików czcionek, `onSettingsChanged`, `Breath.mc`, `Link.mc`, uprawnienie „Communications”): według autora wyeksportowany i opublikowany 23.12.2026 jako wydanie sklepowe 1.6.1; po aktualizacji autor napisał „jest wszystko ok”. Logu eksportu tu nie było, więc nie wiadomo, czy kompilator zgłosił ostrzeżenia, ani które funkcje autor sprawdził na zegarku.
- Wersja 1.6.2 (poprawki po audycie) nie była jeszcze kompilowana kompilatorem Garmina.
- Zgłoszenie autora z 23.12.2026: po aktualizacji do 1.5.0, a potem do 1.6.0, zegarek pokazywał na ekranie startowym 1.4.0 i nie miał nowych funkcji. Przyczyna: do sklepu dwa razy trafił plik zbudowany ze źródeł 1.4.0. Testy z tego raportu nie mogły tego wykryć, bo sprawdzają kod z paczki, a nie plik .iq. Od 1.6.2 INSTALACJA.md ma listę kontrolną przed wgraniem do sklepu (numer na ekranie startowym w symulatorze, numer w nazwie pliku).

## Czego ten test nie obejmuje

- Kompilacji prawdziwym kompilatorem Garmina. Interpreter akceptuje ten sam zapis, ale kompilator może zgłosić ostrzeżenia lub błędy, których tu nie widać.
- Zachowania prawdziwego oprogramowania zegarka: dokładnych czcionek, menu systemowych, szybkości zapisu pliku, pomiaru tętna w zimnej wodzie.
- Zgodności użytych nazw API z dokumentacją Garmina (brak automatycznej kontroli; weryfikuje ją kompilator).
- Wyglądu w Garmin Connect (nazwy i kolejność własnych pól, typ aktywności).
- Dwudziestu zegarków dotykowych (vívoactive, Venu, D2 Air, Legacy, Approach S50) na prawdziwym sprzęcie. Obsługa przesunięciem palca jest sprawdzona tylko w emulatorze. Nie wiadomo, jak te zegarki zgłaszają aplikacji przesunięcie w prawo (jako dotyk, czy także jako klawisz BACK); w najgorszym razie zadziała ono jak BACK. Nie wiadomo też, jak zgłaszają długie przytrzymanie dolnego przycisku: aplikacja rozpoznaje je w chwili puszczenia przycisku, więc potrzebuje tylko zdarzeń „wciśnięty” i „puszczony”, ale jeśli zegarek ich nie wysyła, fazy nie da się tam odrzucić przytrzymaniem. Niepotwierdzone jest też, czy aplikacja mieści się w limicie pamięci tych modeli, bo nie ma tu ich plików z SDK.
- Dokładności szacowanego oddechu na prawdziwym zegarku. Obliczenie jest sprawdzone tylko na zmyślonych seriach. Nie wiadomo, jak czyste są odstępy między uderzeniami z czujnika na nadgarstku w saunie i w zimnej wodzie, jak często szacunek będzie dostępny ani jak bardzo różni się od oddechów policzonych ręcznie. Nie wiadomo też, ile czasu zajmuje obliczenie na wolniejszych zegarkach (co 5 s, do 128 odstępów, 768 wywołań funkcji sinus i cosinus).
- Połączenie z telefonem jest sprawdzone tylko w emulatorze, który udaje telefon. Prawdziwa wymiana przez Connect IQ Mobile SDK nie została potwierdzona: w próbie autora z 22.12.2026 nic nie dotarło, a zegarek pokazywał wersję 1.4.0, która niczego nie wysyła. Nie wiadomo, jak `transmit` zachowuje się na zegarku, gdy na telefonie nie ma aplikacji towarzyszącej, ani czy potwierdzenie z telefonu dociera do zegarka w każdej sytuacji.
- Nazwa aktywności z temperaturą („Sauna 95°C”): nie sprawdzono na zegarku, jak Garmin Connect pokazuje znak stopnia i czy nie skraca dłuższych nazw (najdłuższa możliwa to „Cold plunge -2°C”, 16 znaków).
- Duży tekst na prawdziwym zegarku. Układ jest sprawdzony na czcionkach aplikacji (tych samych plikach, które trafiają na zegarek), ale nie wiadomo, jak większe pismo wygląda na ekranie MIP (m.in. fenix 7X, od którego użytkownika przyszła prośba) ani czy na AMOLED nie jest zbyt duże.
- Pamięci. Z dużym tekstem aplikacja ładuje większe pliki czcionek (na ekranie 260 px pięć krojów tekstu zajmuje 86 KB zamiast 70 KB w plikach PNG; na 454 px odpowiednio więcej), a na liście „Zapis sesji” i w teście przycisków dodatkowo jeden krój zwykłego rozmiaru. Emulator nie liczy pamięci, więc nie wiadomo, ile zapasu zostaje na zegarkach z najmniejszą pamięcią aplikacji. Sprawdzi to symulator Connect IQ (View → Memory) albo sam zegarek.
- Rozmiaru paczki. Każdy z dziewięciu rozmiarów ekranu ma pięć nowych par plików czcionek; plik .iq będzie większy. Nie wiadomo o ile, bo paczkę buduje kompilator.
- Wersja 1.6.2: komunikat „Nie zapisano” jest sprawdzony tylko z odmową zapisu wymuszoną w emulatorze. Nie wiadomo, w jakich sytuacjach prawdziwy zegarek odmawia zapisu ani czy zgłasza to tak, jak przewiduje dokumentacja.
- Wersja 1.6.2: blokada START przez 2 s i nowe teksty nie były oglądane na zegarku. Czytelność jasnoszarych podpowiedzi na ekranie MIP w słońcu jest do oceny przez autora.

Pierwszym krokiem po stronie użytkownika pozostaje symulator Connect IQ (README, krok 7).
