# Brrn – historia zmian

Każda paczka Brrn.zip zawiera ten plik. Wpisy od najnowszego. Wersja angielska: CHANGELOG.md.

Numer wersji: X.Y.Z – druga liczba (Y) rośnie przy nowych funkcjach, trzecia (Z) przy poprawkach i hotfixach; pierwsza (X) przy przełomowych zmianach.

## 1.6.2 – 24.12.2026

Wersja poprawkowa po audycie wersji 1.6.0. Nowych funkcji nie ma.

Poprawki
- Nieudany zapis aktywności jest widoczny. Gdy zegarek odmówi zapisu, podsumowanie zostaje na ekranie z czerwonym „Nie zapisano: 1” i wibracją alarmu; kolejny START lub BACK wraca do menu. Wcześniej aplikacja wracała do menu bez słowa, a nagrania nie było. W sesji z osobnymi aktywnościami podsumowanie podaje, ile faz się nie zapisało.
- START jest ignorowany przez pierwsze 2 sekundy fazy. Drugie naciśnięcie tym samym palcem (albo naciśnięcie zaraz po odpowiedzi na pytanie o typ sauny) kończyło fazę z czasem 0:00, a w sesji zapisywało pustą aktywność i zużywało rundę. BACK działa od pierwszej sekundy.
- Fahrenheit: temperatura jest pokazywana tak, jak została wpisana. Wcześniej 26 z 59 wartości wody i 67 z 151 wartości sauny wracało zmienione o 1 °F (29 °F jako 28 °F), bo aplikacja przechowuje całe °C. Dotyczyło to ekranu fazy, podsumowania, nazwy aktywności („Temp. w nazwie”) i podpowiedzi przy następnym pytaniu. W pliku aktywności temperatura nadal jest w całych °C.
- Statystyki i podsumowanie: czasy od 100 minut są w godzinach i minutach, „120:00 h” zamiast „7200:00”.
- Podpowiedzi i opisy rysowane dotąd ciemnoszarym kolorem są jasnoszare: „BACK: pomiń” w pytaniach, „UP / DOWN: sezony” w statystykach, pozycja na liście („1 / 5”), „nie liczy się” na ekranie przejścia i numer wersji na ekranie startowym. Ciemnoszary na czarnym miał kontrast 2,8:1.
- Podsumowanie: ostrzeżenie po pierwszym BACK brzmi „BACK: odrzuć!” (było „BACK ponownie!”, bez słowa o skutku) i jest widoczne 3 sekundy, tak samo jak ostrzeżenie w trakcie sesji (było 4).
- Wibracja celu przychodzi także wtedy, gdy zegar zegarka spóźni się o więcej niż 5 sekund akurat nad sekundą celu. Nadal tylko raz w fazie.
- Alarm tętna w saunie: wyłączony albo 90–220. Ustawienia w telefonie przyjmują dowolną liczbę; wartość poniżej 90 alarmowała bez przerwy, teraz jest traktowana jak „wyłączony” i tak pokazywana w menu. Na zegarku wybór przeskakuje z „Wył.” od razu na 90.
- Wartości ustawione w telefonie, których lista na zegarku nie ma: „Wibracja co” i „Prowadzenie oddechu” otwierają się na najbliższej pozycji listy zamiast na „Wył.”, a cele i alarmy czasu na najbliższej pełnej minucie (90 s jako 2 min, 20 s jako 1 min, nie „Wył.”). BACK zostawia wartość z telefonu bez zmian.
- Stres i Body Battery z historii zegarka: gdy najnowsza próbka jest pusta, aplikacja sięga po starszą (do pięciu wstecz).

Zmiany
- Numer wersji: kod tej wersji i wydanie w sklepie mają ten sam numer. Sprostowanie do wpisów niżej: wydania sklepowe oznaczone 1.5.0 i 1.6.0 zawierały przez pomyłkę kod wersji 1.4.0. Funkcje opisane pod 1.5.0 i 1.6.0 są w sklepie dostępne od wydania 1.6.1 z 23.12.2026, które zawierało kod 1.6.0 (na ekranie startowym „v1.6.0”).
- INSTALACJA: lista kontrolna „przed wgraniem do sklepu” (jeden folder projektu, numer na ekranie startowym w symulatorze, numer w nazwie pliku eksportu).
- Tytuł ustawienia alarmu tętna w telefonie podaje zakres (90–220).
- Testy: nowy scenariusz dla wszystkich poprawek tej wersji; 42 nowe celowo zepsute wersje w teście mutacyjnym. Z pakowania usunięta kontrola nazw API, która od dawna nie działała (brak kodu wzorcowego) i której wynik był pomijany.

Nie zmienione, choć wymienione w audycie: pozostałe uwagi dotyczące wyglądu i tekstów (kolor podpowiedzi START, wysokość tytułów, jednostki, drobne teksty) czekają na decyzję.

## 1.6.0 – 23.12.2026

Nowości
- Ustawienie „Duży tekst” (domyślnie wyłączone, ostatnie na liście ustawień, także w ustawieniach w telefonie): wszystkie napisy na zegarku są większe o mniej więcej jedną piątą – podpowiedzi i tytuły 15 zamiast 12 px, wiersze tabel 16 zamiast 13 px, nazwy i wartości 22, 25 i 30 zamiast 19, 21 i 26 px (wielkości dla ekranu 260 px, na pozostałych proporcjonalnie). Duże cyfry stopera, zegara i pytań zostają bez zmian, bo już wypełniają ekran. Zmiana działa od razu, bez ponownego uruchamiania aplikacji.
- Z dużym tekstem układ ekranów jest dopasowany: ostrzeżenie po pierwszym BACK w fazie zajmuje dwie linie w miejscu wykresu tętna, na ekranie przejścia nie ma słowa „następnie” (następna faza jest nazwana swoim kolorem), strona CZAS ma cztery wiersze (zmienność tętna zostaje na stronie CIAŁO), podsumowanie w czasie pomiaru „60 s po wyjściu” nie rysuje pierścienia, a pozostały czas pokazuje w wierszu „Tętno po 60 s”, wiersz temperatur w podsumowaniu sesji ma etykietę „Temp.”.
- Oddech szacowany przez aplikację. Zegarki Garmin liczą oddech w trakcie aktywności z samego nadgarstka tylko we własnych profilach Breathwork i Joga, w pozostałych potrzebny jest pasek na klatkę piersiową; bez niego strona CIAŁO pokazywała „--”, a wykres „Oddech” w Garmin Connect był pusty. Teraz, gdy zegarek nie podaje oddechu, aplikacja szacuje go z odstępów między uderzeniami serca (serce bije odrobinę szybciej przy wdechu i wolniej przy wydechu). Szacunek ma na ekranie znak „~” (np. „~12/min”) i trafia do wykresu „Oddech” oraz pola „Średni oddech” aktywności. Wartość podana przez zegarek ma zawsze pierwszeństwo. Szacunek pojawia się po mniej więcej 25–45 s spokojnego siedzenia i znika, gdy sygnał nie jest czysty (ruch, zimne dłonie, nieregularne tętno) – wtedy zostaje „--”. To szacunek, a nie pomiar: zakres 5–40 oddechów na minutę; silna wolna fala ciśnienia krwi (około 6 na minutę) może zostać wzięta za wolny oddech.

Zmiany
- Test przycisków (UP na ekranie startowym) otwiera się z trzema liniami o przekazywaniu sesji aplikacji towarzyszącej na telefonie: ile sesji czeka na zegarku („waiting”), godzina i wynik ostatniej wysyłki („sent”) oraz godzina ostatniej odpowiedzi aplikacji z telefonu („phone app”). Stan dotyczy czasu od uruchomienia aplikacji.
- Na prośbę aplikacji towarzyszącej zegarek odpowiada także wtedy, gdy żadna sesja nie czeka (pustą listą). Dzięki temu po stronie telefonu widać różnicę między „nic do przekazania” a „aplikacja na zegarku nie odpowiada”.
- Podpowiedź na ekranie statystyk jest krótsza: „UP / DOWN: sezony” (na zegarkach dotykowych „przesuń: sezony”). Dłuższa niemal dotykała ostatniego wiersza na części ekranów.
- Ekran „gotowy” sesji: cel, który jest wyłączony, pokazuje samą nazwę („Sauna”, „Mors”) zamiast „0:00”.
- Ekran przejścia: linia „po wyjściu 0:59” jest o włos wyżej, dalej od słowa „następnie”.
- Test przycisków (UP na ekranie startowym) zawsze używa zwykłego rozmiaru pisma.
- README: opis dużego tekstu; usunięta nieaktualna wzmianka o przełączniku czcionek systemowych.
- Testy: przegląd układu każdego ekranu przy skrajnych wartościach – 286 stanów ekranu na 72 konfiguracjach (9 rozmiarów ekranu, polski i angielski, oba rozmiary tekstu, zegarki dotykowe, °F), razem 20 592 ekrany; sprawdzane jest, czy tekst nie wychodzi poza ekran lub pierścień, nie nachodzi na inny tekst ani grafikę i nie zbliża się do sąsiedniego na mniej niż 1,5 px. Kontrola importów modułów w kodzie. Szacowanie oddechu sprawdzone na 260 zmyślonych seriach uderzeń serca (czyste, zaszumione, ze zgubionymi uderzeniami, bez fali oddechu). Test numeru wersji na ekranie startowym.

## 1.5.0 – 20.12.2026

Nowości
- Ustawienie „Temp. w nazwie” (domyślnie wyłączone): aktywność w Garmin Connect nazywa się „Morsowanie 5°C” albo „Sauna 95°C”, w jednostkach zegarka. Bez wpisanej temperatury nazwa zostaje zwykła. Sesja zapisana jako jedna aktywność dostaje w nazwie temperaturę sauny („Sauna 95°C”). Temperatury nadal są też w polach aktywności.

Zmiany
- Nowe uprawnienie „komunikacja”. Służy tylko do przekazania podsumowania sesji aplikacji towarzyszącej na telefonie użytkownika. Nic nie jest wysyłane do autora ani do internetu.
- README: opis temperatury w nazwie.

## 1.4.0 – 17.12.2026

Nowości
- 19 nowych zegarków, razem 103 zegarki.
- Z pięcioma przyciskami: Instinct 3 AMOLED 45 mm i 50 mm oraz Instinct Crossover AMOLED. Działają jak pozostałe zegarki z przyciskami, dotyk jest wyłączony.
- Dotykowe, z obsługą jak na vívoactive (START i BACK przyciskami, przewijanie przesunięciem palca w dół i w górę): Venu, Venu Mercedes-Benz, Venu 2, 2S i 2 Plus, Venu 3 i 3S, Venu 4 41 mm i 45 mm (także D2 Air X15), D2 Air, D2 Air X10, Legacy Darth Vader, First Avenger, Captain Marvel i Rey oraz Approach S50.

Poprawki
- Alarm limitu (czasu albo tętna) znów da się wyciszyć: pierwsze naciśnięcie BACK w trakcie alarmu wycisza go do końca fazy. Czerwony pierścień zostaje, a kolejne naciśnięcia BACK działają jak zwykle. To ustalenie z pierwszych wersji aplikacji, którego w kodzie brakowało.
- Przytrzymanie BACK przez 1,5 s (odrzucenie fazy) jest rozpoznawane w chwili puszczenia przycisku. Działa także na zegarkach, które po długim przytrzymaniu nie wysyłają aplikacji klawisza BACK, co jest możliwe na zegarkach dotykowych, gdzie przesunięcie palca fazy nie odrzuca.
- Sesja, w której każda faza została odrzucona, kończy się powrotem do menu. Wcześniej pojawiało się puste podsumowanie, a przy zapisie jako jedna aktywność można było zapisać aktywność bez żadnej fazy.
- GPS wyłącza się od razu po ostatniej fazie. Przy bardzo krótkim morsowaniu szukał dotąd pozycji jeszcze na ekranie samopoczucia i podsumowania.
- Gdy zegarek odmówi zapisania aktywności, nagranie jest zamykane, więc następna faza nagrywa się normalnie.
- Pasek faz na ekranie sesji mieści się na swoim miejscu także przy 13–20 rundach. Na ekranach 218–280 px rozszerzał się wtedy poza swoje miejsce i nachodził na pierścień postępu.
- Gdy zegarek sam zamknie aplikację w trakcie sesji zapisywanej jako jedna aktywność, aktywność dostaje liczbę rund oraz czasy w wodzie i saunie. Jeśli wszystkie fazy były odrzucone, nie zapisuje się pusta aktywność. Samopoczucie podane przed zamknięciem na ekranie podsumowania trafia do aktywności.

Zmiany
- Ikona startowa w rozmiarach wymaganych przez nowe zegarki: Instinct Crossover AMOLED (38 px), Approach S50 (56 px), Venu, Venu Mercedes-Benz, D2 Air i Instinct 3 AMOLED 45 mm (60 px), Venu 2S (61 px), Venu 2, Venu 2 Plus, Venu 3, Venu 3S i D2 Air X10 (70 px).
- Porządki w kodzie: usunięty kod, który nie mógł się wykonać albo niczego nie zmieniał (kod źródłowy krótszy o 183 wiersze). Działanie i wygląd aplikacji bez zmian: wszystkie ekrany rysują się identycznie jak przed porządkami.

## 1.3.0 – 10.12.2026

Nowości
- Obsługa zegarków dotykowych vívoactive 4, 4S, 5 i 6 (razem 84 zegarki). Mają dwa przyciski, START i BACK, które działają tak samo jak na pozostałych zegarkach. Zamiast UP i DOWN działa przesunięcie palca: w dół jak UP, w górę jak DOWN. Dotyczy to menu, pytań przed sesją, ustawień, statystyk i ekranów danych w trakcie fazy.
- Na vívoactive stuknięcia, przytrzymanie palca i przesunięcia w bok nic nie robią, więc krople wody niczego nie uruchomią. Przesunięcie nie odrzuca fazy nawet przy czerwonym ostrzeżeniu; fazę odrzuca tylko BACK przytrzymany 1,5 s.

Zmiany
- Na zegarkach z pięcioma przyciskami dotyk pozostaje całkowicie wyłączony. Przełącznik dotyku jest zapisany w zasobach budowanych osobno dla każdego modelu i jest włączony tylko dla czterech vívoactive; nie zależy od ustawień ani od oprogramowania zegarka.
- Ikona startowa w rozmiarach wymaganych przez vívoactive 4 (35 px), 4S (30 px) i 5 (56 px).
- Ekran testu przycisków (UP na pierwszym ekranie) pokazuje na dole, czy dotyk jest w danej wersji włączony: „touch off” na zegarku z pięcioma przyciskami, „touch on” na vívoactive.
- README: poprawiony opis zmiany ustawień na zegarku (każde ustawienie otwiera się na osobnym ekranie).

## 1.2.0 – 08.12.2026

Nowości
- Ustawienie „Sesja zaczyna od”: sauny (domyślnie) albo morsowania. Od wybranej fazy zaczyna się każda runda sesji, także w sesji bez limitu rund.

Zmiany
- Ekran „gotowy” w trybie Sesja ma tytuł „Sesja” (było „Sauna”), a cele obu faz są wypisane w kolejności rundy. Nazwy aktywności w Garmin Connect bez zmian.
- Dokumentacja pod publikację na GitHubie: README po angielsku (`README.md`) i po polsku (`README.pl.md`) z linkiem do Connect IQ Store, plik `.gitignore`. Kod aplikacji bez zmian.

Poprawki
- Filtr przesunięć palcem ma większy zapas. Pomiar na Forerunnerze 955: przycisk BACK jest wciśnięty ok. 185 ms, a przesunięcie w prawo zegarek zgłasza jako „wciśnięcie” trwające 2 ms. Próg podniesiony z 15 do 40 ms, żeby przesunięcie nie przeszło także wtedy, gdy zegarek jest akurat zajęty.

## 1.1.0 – 07.12.2026

Nowości
- Typ sauny: Sucha, Parowa, Infrared, Mokra, Solna, Kamienna, Ruska bania, Biosauna, Ziołowa, Caldarium, Combi (domyślnie Sucha, aplikacja podpowiada ostatni wybór). W trybie Sauna pytanie pojawia się po temperaturze, w trybie Sesja przed każdą sauną. BACK pomija pytanie.
- Typ sauny w Garmin Connect: pole „Typ sauny” w aktywności Sauna; w sesji zapisanej jako jedna aktywność w danych okrążeń.
- Temperatura sauny ustawiana co 1 stopień (było co 5°C / 10°F).
- Test przycisków (UP na ekranie startowym): pokazuje, co zegarek wysyła dla przycisków i dotyku.

Poprawki
- Przesunięcie palcem w prawo nie działa już jak przycisk BACK. Zegarki takie jak Forerunner 955 zamieniają ten gest na klawisz BACK, zanim trafi do aplikacji, więc przesunięcia przy pytaniach, na ekranie „gotowy” i w przejściu pomijały pytania, kończyły sesję i zamykały aplikację. BACK jest teraz przyjmowany tylko wtedy, gdy przycisk został fizycznie wciśnięty i przytrzymany przez chwilę.
- Pytania przed sauną w sesji otwierają się od razu, także w czasie zapisu poprzedniej aktywności; sauna rusza sama po odpowiedzi.

## 1.0.3 – 27.11.2026

Poprawki
- START naciśnięty w ciągu 3 s po zapisie poprzedniej aktywności (np. zaraz po odpowiedzi na pytanie o samopoczucie) nie przepada: faza rusza sama, gdy zegarek jest gotowy, a jej czas liczy się od naciśnięcia. Ekran pokazuje wtedy „start za chwilę...”.
- Ekran dotykowy jest teraz naprawdę ignorowany na wszystkich ekranach. Wcześniej dotknięcie działało jak START, a przesunięcie palcem jak BACK (tak zegarek przekazuje dotyk aplikacjom), więc pot w saunie albo woda i ręcznik w przejściu mogły zakończyć fazę, sesję albo zamknąć aplikację. Aplikacja reaguje tylko na przyciski.
- Długie przytrzymanie BACK (skrót systemowy do tarczy zegarka) nie wyprowadza już z aplikacji w trakcie sesji.
- Sesja z osobnymi aktywnościami: nagranie zatrzymuje się w chwili zakończenia fazy, a nie dopiero po odpowiedzi na pytanie o samopoczucie – czas aktywności nie zawiera już czasu pytania.
- Samopoczucie, sumy i Body Battery „po” są zapisywane przy włączonym nagrywaniu także w trybach Morsowanie, Sauna i „jedna aktywność” (wartość ustawiona przy zatrzymanym nagraniu może przepaść).
- Sesja jako jedna aktywność: każda faza to dokładnie jedno okrążenie, bez pustego okrążenia na końcu.
- Statystyki i zapamiętane wartości zapisane przez starsze wersje (bez rekordu sauny) nie powodują błędu.
- Odczyt temperatury, oddechu, stresu i Body Battery co 5 s liczony licznikiem, a nie zegarem systemowym; wilgotność z pogody zawsze jako liczba całkowita.

## 1.0.2 – 26.11.2026

Poprawki
- Garmin Connect: temperatury z jednostką „°C” (było „C”), rodzaj akwenu i nazwa fazy bez dopisku „typ”.
## 1.0.1 – 25.11.2026

Poprawki
- Losowe zamykanie się aplikacji w trybie Sesja: wyniki createField() trzymane przez cały czas nagrania (wcześniej część pól była zwalniana w trakcie nagrania, co według forum Garmina może kończyć aplikację); czcionki ładowane dopiero przy pierwszym użyciu i ciaśniej upakowane – pamięć czcionek na Forerunnerze 955 spada z ok. 400 KB do ok. 120 KB, na ekranach 454 px z ok. 1,3 MB do ok. 350 KB.
- Temperatura wody, rodzaj akwenu, temperatura sauny i pogoda nie zapisywały się w Garmin Connect: na zegarku wartość ustawiona przed startem nagrania przepada. Teraz są zapisywane po starcie nagrania i ponownie tuż przed zapisem.
- Samopoczucie w trybie osobnych aktywności: pytanie pojawia się po każdej fazie, przed zapisem jej aktywności, i trafia do tej aktywności (wcześniej nie zapisywało się wcale).
- Body Battery: brak odczytu w danej chwili nie kasuje ostatniej znanej wartości (wcześniej w aktywności mogło brakować „Body Battery po”).
- Audyt: pogoda czytana tylko przy morsowaniu i w sesji (nie przy samej saunie), a jej błąd nie kończy sesji. Zakres celu i alarmu sauny w ustawieniach telefonu zgodny z zegarkiem (do 180 min).
- Instrukcja obsługi (PL/EN): linki do wsparcia autora jako wyśrodkowane przyciski PayPal i buycoffee.to zamiast adresów w tekście.
- Stabilność nagrywania: każde wywołanie zapisu aktywności jest zabezpieczone. Gdy zegarek odmówi nagrania albo zapisu, faza i aplikacja działają dalej, zamiast się zamykać. Po zapisie i po odrzuceniu fazy nowe nagranie rusza dopiero po 3 s. Zamknięcie aplikacji w trakcie sesji zapisuje to, co zdążyło się nagrać.

## 1.0.0 – 24.11.2026

Pierwsze wydanie.

Nowości
- Trzy tryby: Morsowanie, Sauna i Sesja (sauna i woda na zmianę, od 1 do 20 rund albo bez limitu); przejścia między fazami nie są liczone.
- Pytania przed sesją: temperatura wody, rodzaj akwenu, temperatura sauny (każde można pominąć BACK, aplikacja podpowiada ostatnie wartości); opcjonalnie temperatura przed każdą sauną w sesji.
- Ekran fazy: stoper, cel z pierścieniem postępu i zielonym drugim obiegiem po celu, linia tętna z całej sesji w pięciu kolorach stref, tętno i temperatura.
- Cztery ekrany danych przełączane UP/DOWN: główny, CZAS, SESJA, CIAŁO (zmienność tętna, oddech, stres, Body Battery).
- Alarmy czasu w wodzie i w saunie, alarm tętna w saunie, wibracja co ustawiony czas (30 s – 30 min), prowadzenie oddechu, podświetlenie przy celu i alarmie.
- Po wyjściu: odliczanie minuty do pomiaru tętna po 60 s, samopoczucie 1–5, podsumowanie z uspokojeniem, tętnem min/max i Body Battery przed → po.
- Odrzucenie bieżącej fazy (przytrzymanie BACK lub UP przy ostrzeżeniu); zakończenie sesji BACK ×2.
- Zapis do Garmin Connect jako „Morsowanie” i „Sauna” (typ Inne): pola aplikacji, wykresy zmienności, oddechu i stresu, pogoda w danych okrążenia, punkt GPS; sesja jako osobne aktywności albo jedna aktywność.
- Statystyki sezonu (1 lipca – 30 czerwca) z przełączaniem lat: wejścia do wody i sauny, czasy, rekordy wody i sauny.
- Ustawienia na zegarku, każde na osobnym ekranie; menu z ikonami; obsługa wyłącznie przyciskami.
- Polski i angielski; własne kroje Outfit i DM Mono; 80 zegarków z pięcioma przyciskami: fēnix, MARQ, epix, tactix, quatix, Enduro, Descent, D2, Approach, Forerunner (ekrany od 218 do 466 px).
- Dokumentacja: instrukcje obsługi i instalacji (PL/EN), materiały do publikacji (broszury, Garmin IQ, Facebook, Reddit).
