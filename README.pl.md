# Brrn 1.6.2

[English](README.md) · **Polski**

Aplikacja Connect IQ do morsowania, sauny i sesji (sauna i woda na zmianę) na zegarki Garmin z pięcioma przyciskami (fēnix, MARQ, epix, tactix, quatix, Enduro, Descent, D2, Approach, Forerunner i Instinct AMOLED) oraz dotykowe vívoactive, Venu, D2 Air, Legacy i Approach S50. Interfejs po polsku i po angielsku (język wybiera zegarek).

<a href="https://apps.garmin.com/pl-PL/apps/509bdea7-eaee-40ac-9df0-c5d15f6ef865"><img src="docs/connect-iq-badge.png" alt="Dostępne w Connect IQ Store" width="200"></a>

![Brrn na zegarku Garmin](docs/baner_pl.png)

## Instalacja

Aplikacja jest darmowa. Nie wysyła żadnych danych autorowi ani do internetu. Uprawnienie „komunikacja” służy tylko do przekazania podsumowania sesji aplikacji towarzyszącej na Twoim telefonie. Zainstaluj ją z **[Connect IQ Store](https://apps.garmin.com/pl-PL/apps/509bdea7-eaee-40ac-9df0-c5d15f6ef865)**: otwórz link w telefonie z aplikacją Garmin Connect IQ albo wyszukaj „Brrn” w sklepie. Pola aplikacji w Garmin Connect i ustawienia z telefonu działają tylko przy instalacji ze sklepu.

Jak zbudować aplikację samodzielnie z plików tego repozytorium, opisuje `INSTALACJA.md`.

## Dokumenty

| Plik | Co zawiera |
|---|---|
| [`INSTALACJA.md`](INSTALACJA.md), [`docs/Brrn_instalacja_PL.pdf`](docs/Brrn_instalacja_PL.pdf) | jak zbudować aplikację i wgrać ją na zegarek, krok po kroku |
| [`INSTALL.md`](INSTALL.md), [`docs/Brrn_install_EN.pdf`](docs/Brrn_install_EN.pdf) | the same guide in English |
| [`docs/Brrn_instrukcja_PL.pdf`](docs/Brrn_instrukcja_PL.pdf) | ilustrowana instrukcja obsługi |
| [`docs/Brrn_manual_EN.pdf`](docs/Brrn_manual_EN.pdf) | illustrated user manual |
| [`docs/ekrany.png`](docs/ekrany.png) | wszystkie ekrany aplikacji po polsku |
| [`docs/screens_en.png`](docs/screens_en.png) | all app screens in English |
| [`docs/ekrany_rozmiary.png`](docs/ekrany_rozmiary.png) | ten sam kod na ekranach 218, 260 i 454 px |
| [`docs/RAPORT_TESTOW.md`](docs/RAPORT_TESTOW.md) | wyniki testów tej wersji |
| [`VERSION`](VERSION) | numer wersji aplikacji |
| [`COPYRIGHT.md`](COPYRIGHT.md) | prawa autorskie i składniki obce |
| [`ZMIANY.md`](ZMIANY.md) | historia zmian, od najnowszej wersji |
| [`CHANGELOG.md`](CHANGELOG.md) | the same changelog in English |

Grafiki i instrukcje powstają automatycznie z poleceń rysowania, które wydaje kod aplikacji, więc pokazują ekrany dokładnie tak, jak je liczy program.

![Wszystkie ekrany aplikacji](docs/ekrany.png)

Wersja: zobacz plik `VERSION` (widoczna też na ekranie startowym aplikacji). Numeracja X.Y.Z: nowe funkcje podnoszą Y, poprawki i hotfixy Z. Historia: `ZMIANY.md` / `CHANGELOG.md`.

☕ Jeśli aplikacja Ci się podoba i chcesz podziękować, możesz postawić mi kawę: [PayPal](https://www.paypal.com/paypalme/hbrtkp) · [buycoffee.to](https://buycoffee.to/hbrtkp)

Autor: Hubert Kapuściński. Copyright © 2026 Hubert Kapuściński, wszelkie prawa zastrzeżone (szczegóły: [`COPYRIGHT.md`](COPYRIGHT.md)).

## Co robi

Trzy tryby w menu głównym:

- **Morsowanie** – jedno wejście do wody, zapisywane jako aktywność „Morsowanie".
- **Sauna** – jedno wejście do sauny, zapisywane jako aktywność „Sauna".
- **Sesja** – rundy sauna → woda. Czas przejścia między nimi nie jest liczony.

Przed sesją aplikacja pyta o temperaturę wody, rodzaj akwenu (lista alfabetyczna, przewijana UP/DOWN), temperaturę sauny (co 1°C) i typ sauny (11 pozycji, domyślnie „Sucha”). W trybie Sesja o typ sauny pyta przed każdą sauną. Podpowiada ostatnio wpisane wartości. Każde pytanie można pominąć przyciskiem BACK: jeśli nie znasz temperatury, na ekranie sesji pojawi się odczyt termometru zegarka oznaczony „~” (wartość orientacyjna, zawyżana przez ciepło nadgarstka), a do Garmin Connect temperatura nie trafi. Po zapisaniu aktywności zegarek potrzebuje około 3 sekund na dokończenie pliku; w tym czasie na dole widać „zapisywanie...”, a START jest ignorowany. Po sesji pyta o samopoczucie (1–5) i pokazuje podsumowanie.

### Przyciski w trakcie sesji

| Przycisk | Działanie |
|---|---|
| START | następny krok: wchodzę / wychodzę. Przez pierwsze 2 sekundy fazy START nic nie robi, żeby drugie naciśnięcie tym samym palcem nie zakończyło jej z czasem 0:00 |
| UP / DOWN | przełączanie czterech ekranów danych: główny → Czas (godzina, czasy, tętno) → Sesja (przebieg) → Ciało (tętno, zmienność, oddech, stres, Body Battery) |
| BACK w pytaniach przed sesją | pomiń pytanie (wyjście do menu: BACK na ekranie „Gotowy”) |
| BACK w trakcie alarmu limitu | wycisza alarm do końca fazy (czerwony pierścień zostaje); kolejne naciśnięcia działają jak zwykle |
| BACK dwa razy (w ciągu 3 s) | zakończ całą sesję (po pierwszym naciśnięciu pojawia się czerwone ostrzeżenie) |
| BACK przytrzymany 1,5 s (lub UP przy czerwonym ostrzeżeniu) | odrzuć bieżącą fazę: nie trafia do Garmin Connect ani do statystyk; w sesji ta sama faza zaczyna się od nowa, w morsowaniu i saunie powrót do menu |
| START w podsumowaniu | zapisuje aktywność i wraca do menu. Gdy zegarek odmówi zapisu, podsumowanie zostaje z czerwonym „Nie zapisano: 1” i wibracją alarmu; kolejny START lub BACK wraca do menu |
| BACK dwa razy w podsumowaniu (w ciągu 3 s) | odrzuca nagranie (po pierwszym naciśnięciu czerwone „BACK: odrzuć!”) |
| dotyk | na zegarkach z pięcioma przyciskami wyłączony celowo – mokre palce i krople wody; dotyczy to także przesunięcia w prawo, które zegarek zamienia na BACK. Na zegarkach dotykowych działa tylko przesunięcie w górę i w dół (opis niżej) |
| UP na pierwszym ekranie | test przycisków: pokazuje, co zegarek wysyła aplikacji dla przycisków i dotyku, a na dole, czy dotyk jest w tej wersji włączony (na zegarku z pięcioma przyciskami „touch off”); otwiera się z trzema liniami o przekazywaniu sesji aplikacji towarzyszącej na telefonie (ile czeka, ostatnia wysyłka, ostatnia odpowiedź); START zamyka |

### Zegarki dotykowe (vívoactive, Venu, D2 Air, Legacy, Approach S50)

Na tych zegarkach górny przycisk to START, a dolny to BACK. Oba działają tak, jak w tabeli wyżej. Przycisków UP i DOWN nie ma, więc zastępuje je przesunięcie palca po ekranie:

| Gest | Co robi |
|---|---|
| przesunięcie w dół | to samo co UP: poprzednia pozycja menu, wartość w górę, poprzedni ekran danych |
| przesunięcie w górę | to samo co DOWN: następna pozycja menu, wartość w dół, następny ekran danych |
| stuknięcie, przytrzymanie palca, przesunięcie w bok | nic – zatwierdzanie i cofanie tylko przyciskami |

W trakcie fazy przesunięcie tylko zmienia ekran danych. Fazy nie da się odrzucić gestem, nawet przy czerwonym ostrzeżeniu: służy do tego BACK przytrzymany 1,5 s. Na pierwszym ekranie przesunięcie w dół otwiera test przycisków.

Na zegarkach z pięcioma przyciskami te gesty nie działają. O tym, czy dotyk jest włączony, decyduje zasób wbudowany w wersję aplikacji dla danego modelu (`resources-<zegarek>/data`), a nie ustawienie ani oprogramowanie zegarka.

Osiągnięcie celu czasu sygnalizuje podwójna wibracja; stoper liczy dalej, dopóki nie naciśniesz START, a pod nim pojawia się czas ponad cel (np. „cel 3:00   +1:23"). Pierścień wokół ekranu pokazuje postęp do celu, ze strzałką na końcu. Po celu pierścień zostaje pełny, a czas ponad cel rysuje się na nim jako drugi obieg w kolorze zielonym; po dwukrotności celu cały pierścień jest zielony. 

### Podświetlenie

Przy osiągnięciu celu i przy alarmie ekran zapala się razem z wibracją na około 8 sekund. Przycisk LIGHT działa jak zawsze: zegarek obsługuje go sam i nie przekazuje go aplikacjom, więc aplikacja nie może zmienić jego działania.

### Co trafia do Garmin Connect

Garmin nie ma typu aktywności „sauna" ani „morsowanie", a aplikacje Connect IQ nie mogą dodawać własnych typów. Aktywności zapisują się więc jako typ **Inne** z nazwą „Morsowanie" / „Sauna" oraz własnymi polami: temperatura wody, temperatura sauny, akwen, typ sauny, tętno minimalne, czas uspokojenia, samopoczucie. W sesji zapisanej jako jedna aktywność typ sauny jest w danych okrążeń.

**Pola aplikacji widać w Garmin Connect tylko wtedy, gdy aplikacja jest zainstalowana ze sklepu Connect IQ** (może być jako wersja beta widoczna tylko dla Ciebie). Przy aplikacji wgranej kablem sekcja „Connect IQ" w aktywności jest pusta, choć dane są w pliku. 

**Ważne ograniczenie platformy:** zegarek pozwala nagrywać tylko jedną aktywność naraz. Dlatego sesja ma dwa sposoby zapisu (Ustawienia → „Zapis sesji"):

- **osobne aktywności (domyślnie)** – każda faza to osobna aktywność. Jedna runda = dokładnie dwie aktywności (Sauna + Morsowanie). Trzy rundy = sześć aktywności.
- **jedna aktywność** – cała sesja to jedna aktywność „Sauna" z okrążeniem na każdą fazę (nazwa fazy w danych okrążenia) i polami: liczba rund, łączny czas w wodzie, łączny czas w saunie.

**Temperatura w nazwie** (Ustawienia → „Temp. w nazwie", domyślnie wyłączone): aktywność nazywa się wtedy „Morsowanie 5°C" albo „Sauna 95°C", w jednostkach zegarka. Gdy pytanie o temperaturę zostało pominięte, nazwa zostaje bez temperatury. Sesja zapisana jako jedna aktywność ma w nazwie tylko temperaturę sauny („Sauna 95°C"). Nazwa powstaje w chwili startu nagrania, więc przy pytaniu przed każdą sauną jest to temperatura pierwszej sauny, a gdy sesja zaczyna się od morsowania i temperatura sauny nie jest jeszcze znana, nazwa zostaje „Sauna". Temperatury są zawsze także w polach aktywności.

### Ustawienia

Menu główne → Ustawienia. START otwiera wybrane ustawienie na osobnym ekranie: UP/DOWN zmienia wartość (cele i alarmy czasu co 1 minutę, 0 = wyłączone; alarm tętna: wyłączony albo 90–220, co 5 uderzeń; dla pozostałych lista wartości), START zapisuje, BACK wraca bez zmiany.

| Ustawienie | Domyślnie |
|---|---|
| Cel: morsowanie (Wył. = sesja bez celu, sam stoper) | 10:00 |
| Cel: sauna (Wył. = sesja bez celu) | 15:00 |
| Rundy sesji (0 = bez limitu) | 3 |
| Sesja zaczyna od (sauny / morsowania) | sauny |
| Zapis sesji (osobne aktywności / jedna aktywność) | osobne aktywności |
| Temp. w nazwie (aktywność nazywa się np. „Sauna 95°C”, „Morsowanie 5°C”) | Wył. |
| Wibracja co (30 s, 1, 2, 5, 10, 15, 20, 30 min) | Wył. |
| Alarm: morsowanie | Wył. |
| Alarm: sauna | Wył. |
| Alarm: sauna (tętno) | Wył. |
| Prowadzenie oddechu (4 s wdech / 6 s wydech po wejściu do wody) | Wył. |
| Punkt GPS (pozycja miejsca morsowania) | Wł. |
| Temp. każdej sauny (w sesji pytanie przed każdą sauną; BACK = ta sauna bez temperatury) | Wył. |
| Duży tekst (wszystkie napisy większe o mniej więcej jedną piątą) | Wył. |

Te same ustawienia można wpisać dowolnymi wartościami z telefonu (Garmin Connect / Connect IQ), ale **dopiero gdy aplikacja jest zainstalowana ze sklepu Connect IQ** – Garmin nie udostępnia ustawień z telefonu dla aplikacji wgranych kablem. Można ją opublikować w sklepie jako wersję beta, widoczną tylko dla Ciebie.

### Statystyki

Menu główne → Statystyki: wejścia do wody i do sauny (sesja liczy się jako jedno wejście każdego rodzaju), czas w wodzie i w saunie, rekord wody i rekord sauny. Czasy od 100 minut są podawane w godzinach i minutach („120:00 h”). UP/DOWN przełącza sezony zapisane w historii. Sezon liczy się od 1 lipca do 30 czerwca.

### Krój pisma

Aplikacja rysuje własnymi krojami: Outfit dla nazw, liczb i tabel oraz DM Mono (12 px) dla drobnych napisów (oba na licencji SIL OFL, pliki w `licenses/`), dołączonym jako czcionki bitmapowe w folderach `resources*/fonts` - osobny zestaw dla każdego rozmiaru ekranu. Menu główne i Ustawienia są własnymi ekranami aplikacji, rysowanymi tym samym krojem. Czcionki bitmapowe powstają z plików TTF skryptem autora, który nie jest częścią repozytorium.

**Duży tekst** (Ustawienia → „Duży tekst”, domyślnie wyłączone): napisy mają wtedy osobny, większy zestaw krojów – na ekranie 260 px podpowiedzi i tytuły 15 zamiast 12 px, wiersze tabel 16 zamiast 13 px, nazwy i wartości 22, 25 i 30 zamiast 19, 21 i 26 px. Cyfry stopera, zegara i pytań są te same w obu rozmiarach. Układ ekranów jest do większego pisma dopasowany (m.in. dwuliniowe ostrzeżenie po BACK, cztery wiersze strony CZAS, podsumowanie bez pierścienia w czasie odliczania). W pamięci zegarka jest zawsze tylko jeden zestaw. Test przycisków zostaje w zwykłym rozmiarze.

### Dane o tętnie

- **Tętno min** – najniższe tętno w wodzie.
- **Tętno max** – najwyższe tętno w saunie.
- **Uspokojenie** – po ilu sekundach od wejścia do wody tętno spadło o 10 uderzeń poniżej szczytu z pierwszych 90 sekund (reakcja na zimno).
- **Wykres tętna** – pod celem na ekranie fazy: linia pokazuje tętno od pierwszego START do teraz, biała kropka to chwila obecna. Wysokość i kolor linii zależą od tętna; kolory to pięć stopni liczonych od tętna maksymalnego z profilu Garmina (niebieski poniżej 50%, zielony, żółty, pomarańczowy, czerwony powyżej 80%). Linia rośnie od lewej, a gdy pole się zapełni, punkty są łączone po dwa.
- **Zmienność (ms)** – RMSSD z ostatnich ok. 30–40 uderzeń: im większa, tym spokojniejsza praca serca. Widać ją na ekranach CZAS i CIAŁO, a w Garmin Connect jako wykres i średnią. Dane pochodzą z odstępów między uderzeniami: z pasem piersiowym są pewne, z czujnika na nadgarstku zegarek może ich nie dostarczać.
- **Oddech i stres** – oddechy na minutę i stres 0–100. Widać je na czwartym ekranie danych, a w Garmin Connect jako wykresy. Zegarek może ich nie podawać w trakcie aktywności; wtedy na ekranie jest „--”, a do pliku nic nie trafia.
- **Oddech szacowany** – zegarki Garmin liczą oddech w trakcie aktywności z samego nadgarstka tylko w profilach Breathwork i Joga; w pozostałych potrzebny jest pasek na klatkę piersiową. Gdy zegarek nie podaje oddechu, aplikacja szacuje go sama z odstępów między uderzeniami serca: serce bije odrobinę szybciej przy wdechu i wolniej przy wydechu, a aplikacja liczy te fale w ostatnich 50 sekundach. Szacunek jest oznaczony znakiem „~” (np. „~12/min”) i trafia do wykresu „Oddech” i pola „Średni oddech”. Wartość z zegarka ma zawsze pierwszeństwo. Szacunek pojawia się po około 25–45 s spokojnego siedzenia; gdy sygnał nie jest czysty (ruch, zimne dłonie, nieregularne tętno), zostaje „--”. Zakres 5–40 oddechów na minutę. To szacunek, nie pomiar: silna wolna fala ciśnienia krwi (około 6 na minutę) może zostać wzięta za wolny oddech, a dokładność na nadgarstku nie była porównana z liczeniem oddechów.
- **Źródła danych** – stres i oddech aplikacja czyta z monitora aktywności zegarka; stres, gdy go tam nie ma, z historii czujników, a oddech z własnego szacunku. Body Battery pochodzi z historii czujników, więc może być sprzed kilku minut.
- **Pogoda** – przy morsowaniu i sesji aplikacja zapisuje do aktywności temperaturę powietrza, temperaturę odczuwalną, wiatr i wilgotność z prognozy w zegarku (dane pochodzą z telefonu, więc mogą być nieaktualne albo niedostępne). W Garmin Connect są w danych okrążenia.
- **Fazy w okrążeniach** – w trybie jednej aktywności każde okrążenie ma nazwę fazy (Sauna / Mors).
- **Body Battery** – wartość przed sesją i po niej, w podsumowaniu („62 → 57”) i w polach aktywności.
- **Tętno po 60 s** – tętno zmierzone minutę po wyjściu. Przez tę minutę podsumowanie pokazuje zielony pierścień odliczania („PODSUMOWANIE ZA 0:xx"), a w sesji ekran przejścia pasek „po wyjściu 0:xx"; START kończy pomiar od razu. Pojawia się w podsumowaniu, jeśli w tym czasie nie zaczęła się kolejna faza.

Pomiar z nadgarstka w zimnej wodzie bywa zawodny; pas piersiowy sparowany z zegarkiem działa lepiej.

## Testy

Wersje do sklepu są budowane kompilatorem Garmina (SDK 9.3), a aplikacja jest używana na Forerunnerze 955. Dodatkowo każda wersja przechodzi przez interpreter Monkey C z podstawionym zegarkiem, który wykonuje prawdziwe pliki z `source/`: wszystkie tryby, każdy przycisk na każdym ekranie, alarmy, zapis aktywności i statystyki, a na koniec kilkadziesiąt tysięcy losowych naciśnięć. Osobny krok mierzy, czy napisy mieszczą się na okrągłym ekranie w rozmiarach od 218 do 466 px.

Wyniki dla bieżącej wersji: `docs/RAPORT_TESTOW.md`. Narzędzia testowe (folder `testy/`, o którym mówi raport) są materiałem roboczym autora i nie wchodzą do repozytorium.

## Zgłoszenia

Błędy i pomysły zgłaszaj w zakładce **Issues** tego repozytorium. Przy błędzie podaj model zegarka, wersję aplikacji (widać ją na ekranie startowym) i co było na ekranie.

## Jak zbudować i wgrać na zegarek

Pełna instrukcja krok po kroku jest w pliku `INSTALACJA.md` (to samo w PDF: `docs/Brrn_instalacja_PL.pdf`). W skrócie: Java, Visual Studio Code, Connect IQ SDK Manager, rozszerzenie Monkey C, klucz dewelopera, polecenie „Monkey C: Build for Device”, skopiowanie `Brrn.prg` do `GARMIN/APPS` na zegarku.

W `manifest.xml` są 103 zegarki. 83 z nich mają pięć przycisków: fēnix 5 Plus–9 Pro Solar, MARQ Gen 1–3, epix 2 / epix 2 Pro, Enduro 1–4, Descent Mk2/Mk3/G2, D2 Mach 1/Mach 2/Mach 2 Pro, Approach S70/S72, Forerunner od 70 do 970, Instinct 3 AMOLED i Instinct Crossover AMOLED. Przez wspólny sprzęt obejmuje to także tactix 7/8, quatix 6/7/8, Enduro 2 i D2 Mach 1 Pro. Pozostałe 20 to zegarki dotykowe: vívoactive 4, 4S, 5 i 6, Venu (także Mercedes-Benz), Venu 2, 2S i 2 Plus, Venu 3 i 3S, Venu 4, D2 Air i D2 Air X10, Legacy (Darth Vader, First Avenger, Captain Marvel, Rey) oraz Approach S50. Pełna lista i opis w `INSTALACJA.md`.

## Struktura projektu

```
README.md / README.pl.md     opis projektu (EN / PL)
INSTALACJA.md / INSTALL.md   budowanie i instalacja (PL / EN)
COPYRIGHT.md                 prawa autorskie
ZMIANY.md / CHANGELOG.md     historia zmian (PL / EN)
ikona_512.png                ikona aplikacji w pełnym rozmiarze
VERSION                      numer wersji
docs/                        instrukcje PDF, arkusze ekranów, baner, raport z testów
docs/RAPORT_TESTOW.md        wyniki testów tej wersji
manifest.xml                 lista urządzeń, uprawnienia, języki
monkey.jungle                konfiguracja budowania
resources/                   zasoby domyślne (angielski)
  strings/strings.xml
  settings/                  ustawienia i ich wartości domyślne
  data/data.xml              przełącznik dotyku (domyślnie wyłączony)
  fit/fitcontributions.xml   własne pola w Garmin Connect
  drawables/                 ikona
  fonts/                     czcionki i ikony faz aplikacji (260 px)
resources-pol/strings/       polskie tłumaczenie
resources-round-*/           ikona i czcionki dla pozostałych rozmiarów ekranu (218, 240, 280, 360, 390, 416, 454, 466 px)
resources-<zegarek>/         ikona w rozmiarze wymaganym przez dany model; dla zegarków dotykowych przełącznik dotyku
licenses/                    licencje krojów Outfit i DM Mono
source/
  BrrnApp.mc                 start aplikacji, ekran powitalny
  Buttons.mc                 obsługa przycisków, odrzucanie dotyku, test przycisków
  Menus.mc                   menu główne, akwen, typy saun, ustawienia
  Flow.mc                    kolejność ekranów
  SessionModel.mc            logika sesji: fazy, czas, alarmy, tętno, GPS
  Breath.mc                  oddech szacowany z odstępów między uderzeniami serca
  SessionView.mc             ekran sesji i przyciski
  Recorder.mc                zapis aktywności (FIT)
  Pickers.mc                 wybór liczby (temperatura, samopoczucie)
  SummaryView.mc             podsumowanie
  Stats.mc                   statystyki sezonu
  Link.mc                    przekazywanie sesji aplikacji towarzyszącej na telefonie
  Config.mc, Util.mc         ustawienia, funkcje pomocnicze
```

Typ aktywności ustawia się w `source/Recorder.mc` (`Activity.SPORT_GENERIC`). Kolejny język to nowy folder `resources-xxx/strings/strings.xml` i wpis w `manifest.xml`.

Materiały do publikacji w sklepie i narzędzia testowe (`promo/`, `testy/`), o których wspominają instrukcja instalacji i raport z testów, są materiałami roboczymi autora i nie są częścią repozytorium.
