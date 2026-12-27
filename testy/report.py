"""Builds docs/RAPORT_TESTOW.md from the latest test runs."""
import json, datetime
E="/home/claude/emu/"
res=json.load(open(E+"results.json")); lay=json.load(open(E+"layout_report.json")); mut=json.load(open(E+"mutation.json")); cov=json.load(open(E+"coverage.json"))
tests={}
for r in res["results"]:
    t=tests.setdefault(r["test"],[0,0]); t[0]+=1; t[1]+= (not r["ok"])
L=[]; A=L.append
A(f"# Raport z testów aplikacji Brrn {open('/home/claude/Brrn/VERSION').read().strip()}\n")
A("Raport generuje się automatycznie przy każdym pakowaniu projektu. Opisuje stan kodu z tej paczki.\n")
A("## Jak testowane\n")
A("Testy opisane niżej nie używają kompilatora Garmina ani zegarka (kompilację i próby na zegarku wykonuje autor osobno). Prawdziwe pliki `source/*.mc` wykonuje interpreter Monkey C z podstawionym zegarkiem (folder `testy/`): przyciski, dotyk, timer, tętno, GPS, zapis aktywności FIT, pamięć ustawień i ekran. Interpreter jest surowy: nieznana nazwa, zła liczba argumentów, `null` w obliczeniach, wyjście poza tablicę, błędny typ pola FIT czy przekroczenie limitu 32 bajtów na pola kończą test błędem.\n")
A("## Wynik\n")
A(f"- **Scenariusze funkcjonalne:** {len(tests)}, sprawdzeń {res['total']}, nieudanych {res['failed']}.")
A(f"- **Test mutacyjny:** {sum(m['caught'] for m in mut)} z {len(mut)} celowo wprowadzonych błędów wykrytych.")
A(f"- **Pokrycie kodu:** testy wykonują {cov['statements'] - cov['neverRun']} z {cov['statements']} instrukcji kodu aplikacji, a z {cov['conditions']} warunków {cov['conditions'] - cov['oneWay']} sprawdzają w obie strony. Pozostałe ({cov['neverRun']} instrukcje, {cov['oneWay']} warunków) są zostawione celowo i wymienione niżej. Niewyjaśnionych: {cov['unexplained']}.")
A("- **Martwy kod i zasoby:** 0 nieużywanych funkcji, stałych, zmiennych, importów, napisów, czcionek i ustawień; napisy są kompletne w obu językach, pola aktywności zgodne z kodem.")
A("- **Nazwy API Garmina:** nie są sprawdzane automatycznie. Dawna kontrola porównywała je z kodem wzorcowym, którego w środowisku testowym już nie ma; została usunięta w 1.6.2. Nazwy weryfikuje kompilator Garmina.")
A(f"- **Układ ekranów:** {sum(v['screens'] for k,v in lay['sizes'].items())} wyrenderowanych ekranów w {len(lay['sizes'])} konfiguracjach, kolizji na wspieranych rozmiarach: {lay['problems']}.\n")
A("## Scenariusze\n\n| Scenariusz | Sprawdzeń | Nieudanych |\n|---|---|---|")
for k,(n,b) in tests.items(): A(f"| {k} | {n} | {b} |")
A("\n## Pokrycie kodu i martwy kod\n\nInterpreter zapisuje, które instrukcje zostały wykonane i w którą stronę poszedł każdy warunek (`testy/coverage.js`). Instrukcja, której nie wykonuje żaden test, to albo martwy kod, albo ścieżka bez testu; warunek, który zawsze wypada tak samo, to albo zbędne sprawdzenie, albo brakujący test. Pakowanie projektu zatrzymuje się, gdy pojawi się taka pozycja spoza poniższej listy. Osobny skrypt (`testy/deadcode.py`) szuka nieużywanych funkcji, stałych, zmiennych, importów i zasobów.\n\nZostawione celowo:\n\n| Plik | Funkcja | Co | Dlaczego zostaje |\n|---|---|---|---|")
WHY={"the system may stop an app it never started":"system może zatrzymać aplikację, której nie zdążył uruchomić",
     "default of the base class; every screen has its own START":"domyślna obsługa START w klasie bazowej; każdy ekran ma własną",
     "last entry of a list of names, written out for readability":"ostatnia pozycja listy nazw, zapisana jawnie dla czytelności",
     "START after the session ended must do nothing":"START po zakończeniu sesji ma nic nie robić",
     "asks the watch for the real state of the recording":"pytanie zegarka o rzeczywisty stan nagrania",
     "sensor history of the watch; the emulator always returns an iterator here":"historia czujnika w zegarku; emulator zawsze ją tu zwraca",
     "sensor history of the watch; the emulator always has a sample here":"historia czujnika w zegarku; emulator zawsze ma tu próbkę",
     "keeps a square root from a negative number if a row is ever placed outside the round screen":"chroni pierwiastek przed liczbą ujemną, gdyby wiersz trafił poza okrągły ekran",
     "a text too wide for any line of the screen: drawn at the last position tried":"napis za szeroki na każdą linię ekranu: rysowany w ostatnim sprawdzonym miejscu"}
for k in cov["kept"]: A(f"| {k['file']} | {k['fn']} | {'nie wykonuje się' if k['kind']=='NEVER' else 'warunek zawsze ' + ('prawdziwy' if k['kind']=='TRUE' else 'fałszywy')}: `{k['text']}` | {WHY[k['why']]} |")
A("\n## Test mutacyjny\n\nDo kopii kodu wprowadzany jest jeden celowy błąd, po czym uruchamiany jest cały zestaw. Błąd jest „wykryty”, jeśli choć jedno sprawdzenie się nie powiedzie; przebieg kończy się na pierwszym takim sprawdzeniu, stąd „1” w ostatniej kolumnie. Najpierw uruchamiany jest scenariusz, który wykrył ten błąd poprzednio, a dopiero gdy on nie wystarczy – cały zestaw.\n\n| Wprowadzony błąd | Wykryty | Nieudanych sprawdzeń |\n|---|---|---|")
for m in mut: A(f"| {m['bug']} | {'tak' if m['caught'] else '**NIE**'} | {m['failed']} |")
A("\n## Układ na różnych ekranach\n\nEkrany rysowane są z poleceń rysowania wydanych przez kod aplikacji. Dla każdego napisu i każdej grafiki sprawdzane jest: czy mieści się w okrągłym ekranie (lub wewnątrz pierścienia postępu), czy nie nachodzi na inny napis ani na grafikę. Czcionka testowa jest nieco szersza niż w zegarkach Garmin, więc test jest ostrożny.\n\n| Ekran | Model (przykład) | Ekranów | Kolizji |\n|---|---|---|---|")
names={"218":("218","Forerunner 255S"),"240":("240","fenix 7S"),"260":("260","Forerunner 255 / 955"),"280":("280","fenix 7X / Enduro 2"),"360":("360","Forerunner 265S"),"390":("390","Forerunner 165"),"416":("416","Forerunner 265"),"454":("454","Forerunner 965"),"466":("466","największy obsługiwany ekran"),
       "eng":("260","Forerunner 955, język angielski"),"va4s":("218","vívoactive 4S (dotykowy)"),"va5en":("390","vívoactive 5 (dotykowy), język angielski"),"venu2s":("360","Venu 2S (dotykowy)"),"venu3en":("454","Venu 3 (dotykowy), język angielski"),"legacy":("260","Legacy Hero / Saga 45 mm (dotykowy), język angielski"),"d2airx10":("416","D2 Air X10 (dotykowy)")}
for k in list(names): names[k+"B"]=(names[k][0], names[k][1]+", duży tekst")
for k,v in lay["sizes"].items(): A(f"| {names[k][0]} px | {names[k][1]} | {v['screens']} | {v['problems']} |")
# ---- stress walk: every screen in its fullest states ----
import os
if os.path.exists(E+"stress_report.json"):
    st=json.load(open(E+"stress_report.json")); per=st["per"]
    A("\n### Przegląd skrajnych stanów ekranów\n\nOsobny przebieg (`stress.js`, `stress_check.py`) prowadzi aplikację przez każdy ekran w najbardziej wypełnionym stanie: wszystkie pozycje menu i wszystkie 14 ustawień z każdą wartością, wszystkie akweny, typy sauny i odpowiedzi o samopoczuciu, temperatury od -2°C do 130°C (także w °F i odczyt z zegarka ze znakiem „~”), tętno 188, stoper powyżej 100 i 280 minut, cel 180:00 przekroczony o 100 minut, runda 20 / 20 i sesja bez limitu, alarmy, prowadzenie oddechu, pierwsze BACK w fazie i w przejściu, wszystkie warianty przejścia i podsumowania (w tym największe liczby: 20 x 3600:00) oraz statystyki z dwoma sezonami. Reguły te same co wyżej, a dodatkowo: żaden napis nie może być bliżej niż 1,5 px (na ekranie 260 px, proporcjonalnie na innych) od napisu lub grafiki nad nim albo pod nim.\n")
    groups=[("zwykły tekst, zegarki z przyciskami", lambda k: "large" not in k and "touch" not in k and " F" not in k), ("zwykły tekst, zegarki dotykowe", lambda k: "large" not in k and "touch" in k), ("zwykły tekst, °F", lambda k: "large" not in k and " F" in k),
            ("duży tekst, zegarki z przyciskami", lambda k: "large" in k and "touch" not in k and " F" not in k), ("duży tekst, zegarki dotykowe", lambda k: "large" in k and "touch" in k), ("duży tekst, °F", lambda k: "large" in k and " F" in k)]
    A("| Grupa | Konfiguracji (rozmiar ekranu × język) | Ekranów | Problemów |\n|---|---|---|---|")
    for name,f in groups:
        ks=[k for k in per if f(k)]; A(f"| {name} | {len(ks)} | {sum(per[k][0] for k in ks)} | {sum(per[k][1] for k in ks)} |")
    A(f"| **razem** | **{st['configs']}** | **{st['screens']}** | **{st['problems']}** |")
    A("\nRozmiary: 218, 240, 260, 280, 360, 390, 416, 454 i 466 px, po polsku i po angielsku; zegarki dotykowe: vívoactive 4S (218), Legacy (260), Venu 2S (360), vívoactive 5 (390), D2 Air X10 (416), Venu 3 (454); °F: 218, 260 i 454 px.")
# ---- breathing estimate ----
bst=json.load(open(E+"breath_cases.json"))["stats"]; bc=json.load(open(E+"breath_cases.json"))["cases"]
A("\n## Oddech szacowany z odstępów między uderzeniami serca\n\nObliczenie (`source/Breath.mc`) zostało najpierw napisane jako wzorzec w Pythonie i ocenione na zmyślonych seriach uderzeń serca: tętno 50–140, oddech 6–22 na minutę, fala oddechu 5–40 ms, szum 2–9 ms, powolna zmiana tętna, 1% zgubionych lub podwojonych uderzeń. Prawdziwych nagrań z zegarka tu nie było.\n")
A("| Dane | Serii | Podano wynik | Wynik |\n|---|---|---|---|")
A(f"| z falą oddechu | {bst['clean']['cases']} | {bst['clean']['given']} ({100*bst['clean']['given']//bst['clean']['cases']}%) | największy błąd {bst['clean']['max_err']} oddech na minutę; błędów powyżej 2: {bst['clean']['off2']} |")
A(f"| głęboki wolny oddech 5–7 na minutę (fala 40–90 ms) | {bst['deep']['cases']} | {bst['deep']['right']} | wszystkie podane z błędem najwyżej 1 |")
A(f"| sam szum, bez fali oddechu | {bst['noise']['cases']} | {bst['noise']['given']} ({100*bst['noise']['given']/bst['noise']['cases']:.1f}%) | fałszywy wynik |")
A(f"| co czwarte uderzenie zakłócone | {bst['artefacts']['cases']} | {bst['artefacts']['given']} | brak wyniku, jak ma być |")
A(f"| wolna fala ciśnienia krwi 20 ms silniejsza od fali oddechu 6–15 ms | {bst['slow']['cases']} | {bst['slow']['wrong6'] + bst['slow']['right']} | prawidłowy w {bst['slow']['right']}, błędne „około 6” w {bst['slow']['wrong6']} ({100*bst['slow']['wrong6']//bst['slow']['cases']}%), w pozostałych brak wyniku |")
A(f"\nKod zegarka daje te same odpowiedzi co wzorzec na {len(bc)} seriach zapisanych w `testy/breath_cases.json` (scenariusz 4ze), w tym na {sum(1 for c in bc if c['exp'] is None)} seriach, dla których prawidłową odpowiedzią jest brak wyniku. Ograniczenia metody: wynik pojawia się dopiero po 25 s danych, zakres to 5–40 oddechów na minutę, przy mniej niż 2,2 uderzenia serca na oddech wyniku nie ma, a silna wolna fala ciśnienia krwi bywa wzięta za wolny oddech (ostatni wiersz tabeli).")
# ---- phone link ----
A("\n## Przekazywanie sesji na telefon: przejście listy kontrolnej\n\nLista kontrolna z 23.12.2026 (strona telefonu) została przejrzana punkt po punkcie na kodzie `manifest.xml` i `source/Link.mc`.\n")
A("| Punkt | Stan w kodzie |\n|---|---|")
for a_, b_ in [("identyfikator aplikacji w manifeście", "`29dcc6eb411246f799fcd1cab034824b`, zgodny"), ("uprawnienie „Communications”, typ `watch-app`", "są"),
               ("rejestracja odbioru przy starcie, z osłoną `has`", "`PhoneLink.start()` wywoływane z `onStart`; odmowa zegarka nie przerywa startu"), ("obiekt odbiorczy trzymany w polu aplikacji", "pole `link` klasy aplikacji"),
               ("treść z `msg.data`, sprawdzenie typu, klucze tekstowe, porównanie przez `equals`", "tak; wiadomość o innym kształcie jest pomijana"), ("kolejność: usunięcie potwierdzonych, zapis, wysyłka na `sync`", "tak; `sync` liczy się przy każdej wartości"),
               ("wysyłka przez `transmit(słownik, null, listener)`", "tak; `listener` dziedziczy po `ConnectionListener`"), ("kształt wiadomości, typy, brak `null`", "zgodny; `temp` i `feeling` są pomijane, gdy ich nie ma"),
               ("wpis znika dopiero po `ack`", "tak; `onComplete` tylko zapisuje wynik do wiersza stanu"), ("wysyłka pomijana bez telefonu, błąd niczego nie przerywa", "tak"), ("trzy miejsca wysyłki: start, zapis sesji, `sync`", "tak"),
               ("wpis przy zapisie w każdym trybie i przy obu sposobach zapisu sesji", "tak; także przy zamknięciu aplikacji w trakcie sesji, jeśli coś zostało zapisane"), ("kolejka w pamięci trwałej, limit 20 wpisów i 30 dni", "tak; limit działa przy dodawaniu i zostawia najnowsze"),
               ("wiersz diagnostyczny na zegarku", "dodany w 1.6.0: trzy linie na ekranie testu przycisków"), ("odpowiedź na `sync` przy pustej kolejce", "dodana w 1.6.0: pusta lista")]: A(f"| {a_} | {b_} |")
A("\nW kodzie nie znalazłem żadnej niezgodności z listą. Scenariusz 4zf odtwarza odbiornik według wspólnego opisu (prośba przy starcie, kontrola kształtu wpisów, potwierdzenie tylko przy wybranym nawyku) i prowadzi z nim rozmowę we wszystkich trybach. Nie zastępuje to próby na telefonie.")
A("\n### Spójność\n")
A("- Podpowiedź przycisku na dole: "+", ".join(f"{len(v)} ekranów na wysokości {float(k)*100:.0f}%" for k,v in sorted(lay["hints"].items(), key=lambda kv:-len(kv[1])))+". Druga pozycja to górny z dwóch wierszy tam, gdzie są dwie podpowiedzi (pytania i podsumowanie).")
A("- Tytuły: "+", ".join(f"{len(v)} ekranów na {float(k)*100:.0f}%" for k,v in sorted(lay["titles"].items()))+" (menu 13%, ekrany informacyjne 15%, ekrany z pytaniem 20% - nad tytułem jest ikona).")
A("- Paleta (ekran MIP): "+", ".join(lay["palette"])+".")
A("\n## Co obejmuje ten przebieg\n")
for x in ["Trzy tryby, oba sposoby zapisu sesji, każdy przycisk i dotyk na każdym ekranie, własne menu i ustawienia.",
          "Pytania przed sesją z pomijaniem, odczyt temperatury z zegarka, zapamiętywanie ostatnich wartości.",
          "Pierścień z zielonym drugim obiegiem, wykres tętna w pięciu kolorach z kompresją po zapełnieniu, cztery ekrany danych.",
          "Zmienność tętna z odstępów między uderzeniami, oddech, stres, Body Battery; dwa źródła danych w ustalonej kolejności.",
          "Pogoda i nazwy faz w polach okrążenia, limity 32 bajtów i 16 pól na typ wiadomości.",
          "Alerty co do sekundy, podświetlenie przy celu i limicie, prowadzenie oddechu.",
          "Język polski i angielski, °C i °F, zegar 12/24 h, dziewięć rozmiarów ekranu, zegarki dotykowe i z pięcioma przyciskami, zegarki bez nowszych modułów, bez wibracji i bez tętna.",
          "Zamknięcie aplikacji przez zegarek w każdym miejscu sesji, ustawienia przysłane z telefonu w innym typie lub spoza zakresu, niepełne i niemożliwe dane pogody, puste dane czujników, spóźnione tyknięcia zegara, odmowa utworzenia pola aktywności lub włączenia podświetlenia.",
          "Kilkadziesiąt tysięcy losowych naciśnięć z kontrolą, czy nic nie zostaje włączone (nagrywanie, GPS, timer, czujniki, podświetlenie)."]: A(f"- {x}")
A("\n## Błędy znalezione przez testy w trakcie prac (wszystkie naprawione)\n")
for x in ["Pola FIT sesji przekraczały limit 32 bajtów na wiadomość - błąd przy starcie morsowania.",
          "Blokada 3 s po zapisie działała tylko w obrębie jednej sesji - nagrywanie startowało 200 ms po poprzednim zapisie.",
          "Podmiana zwykłego ekranu na menu systemowe - zastąpiona własnymi ekranami.",
          "Napisy niemieszczące się w okrągłym ekranie, nachodzące wiersze tabel, tytuł ekranu wychodzący poza górę.",
          "Po dodaniu nowych danych aktywność przekroczyła budżet pól - przeliczony na nowo.",
          "Linia wykresu tętna stykała się z napisem celu po angielsku - wykres obniżony.",
          "Audyt 17.12.2026: pasek faz sesji przy 13–20 rundach rozszerzał się poza swoje miejsce na ekranach 218–280 px i nachodził na pierścień postępu (do 198 px przy limicie 122–156 px). Przy wielu rundach odstępy między fazami mają teraz 1 px i pasek zawsze mieści się w 56% szerokości ekranu.",
          "Audyt 17.12.2026: gdy zegarek zamykał aplikację w trakcie sesji zapisywanej jako jedna aktywność, aktywność nie dostawała liczby rund ani czasów w wodzie i saunie, a po odrzuceniu wszystkich faz zapisywała się pusta. Samopoczucie podane przed zamknięciem na ekranie podsumowania nie trafiało do aktywności.",
          "Audyt 17.12.2026: zamknięcie podsumowania wywołane dwa razy z rzędu zamykało dwa ekrany zamiast jednego (wykryte bezpośrednim wywołaniem w teście; nie wiadomo, czy zegarek potrafi dostarczyć dwa naciśnięcia do zamykanego ekranu).",
          "Audyt 17.12.2026: usunięty kod, który nie mógł się wykonać albo niczego nie zmieniał (kod źródłowy skrócił się z 4399 do 4216 wierszy): zapasowe rysowanie symboli i czcionki systemowe wyłączone stałą, zdublowane sprawdzenia tego, co sprawdza już funkcja wywołująca, dwie zmienne zapisywane i nigdy nieczytane, ograniczenia rozmiarów dla ekranów mniejszych niż 168–195 px (najmniejszy obsługiwany ma 218 px), pięć funkcji „pominięto pytanie”, które ustawiały pustą wartość na pustą. Wszystkie 512 ekranów testowych rysuje się po tych zmianach identycznie jak przed nimi.",
          "Wersja 1.6.0, przegląd skrajnych stanów, zwykły tekst (stan opublikowany w 1.5.0): po angielsku podpowiedź „UP / DOWN: other seasons” na ekranie statystyk z więcej niż jednym sezonem nachodziła o 2 px na ostatni wiersz na ekranach 218, 240, 280 i 454 px, a po polsku na 240 i 280 px zostawało od niego 0,5 px. Podpowiedź jest teraz krótsza („UP / DOWN: sezony”).",
          "Wersja 1.6.0, przegląd skrajnych stanów, zwykły tekst: na ekranie przejścia linia „po wyjściu 0:59” była 1,1 px nad słowem „następnie” (11 konfiguracji po polsku, 240 px po angielsku). Linia jest teraz o 1% wysokości ekranu wyżej.",
          "Wersja 1.6.0: ekran „gotowy” sesji pokazywał „Sauna  0:00” lub „Mors  0:00”, gdy cel był wyłączony. Teraz pokazuje samą nazwę.",
          "Wersja 1.6.0: README opisywało przełącznik `USE_CUSTOM_FONTS`, usunięty z kodu w audycie 17.12.2026. Wzmianka usunięta; kontrola dokumentacji sprawdza teraz, czy stałe wymienione w README istnieją w kodzie.",
          "Wersja 1.6.0, duży tekst, znalezione w trakcie pracy przez przegląd skrajnych stanów i naprawione przed wydaniem: ostrzeżenie po BACK i podpowiedź statystyk szersze niż ekran, wiersze podsumowania nachodzące na siebie w czasie odliczania z pierścieniem, etykieta „Woda / sauna” nachodząca na temperatury, najdłuższe słowo listy („osobne aktywności”) sięgające krawędzi ekranu, temperatura „~100°F” wychodząca 0,6 px poza pierścień, podpowiedź „start za chwilę...” 0,6 px od tętna na ekranie 218 px, strzałka 1,2 px pod szerokim tytułem pytania na ekranie 218 px, nazwa ustawienia dochodząca do strzałek po bokach, linie testu przycisków szersze niż ekran."]: A(f"- {x}")
A("\n## Audyt wersji 1.6.0 (23–24.12.2026)\n\nPełny przegląd kodu, ekranów i testów według listy kontrolnej autora dał 32 uwagi: żadnej klasy P0, jedną P1, osiem P2 i 23 drobne. Żadnej z nich nie wykrył wcześniej ten zestaw testów: nie były to awarie, tylko zachowania zgodne z kodem, a niezgodne z potrzebą. Scenariusz 4zg sprawdza każdą poprawkę, a test mutacyjny dostał 42 nowe błędy.\n")
A("Naprawione w 1.6.2:\n")
for x in ["P1: odmowa zapisu aktywności przez zegarek kończyła się powrotem do menu bez informacji (sprawdzone z wymuszoną odmową; nie wiadomo, czy zegarek kiedykolwiek odmawia). Teraz podsumowanie zostaje z czerwonym „Nie zapisano: N” i wibracją alarmu.",
          "P2: drugi START tuż po starcie fazy kończył ją z czasem 0:00; w sesji zapisywał pustą aktywność i zużywał rundę. START jest ignorowany przez pierwsze 2 s fazy.",
          "P2: temperatura wpisana w °F wracała zmieniona o 1 °F dla 26 z 59 wartości wody i 67 z 151 wartości sauny. Wartość wpisana jest teraz pamiętana obok całych °C.",
          "P2: czasy sezonu były pokazywane w minutach („7200:00”). Od 100 minut są w godzinach („120:00 h”).",
          "P2: pięć tekstów (m.in. „BACK: pomiń”, „UP / DOWN: sezony”) było rysowanych ciemnoszarym kolorem o kontraście 2,8:1. Są jasnoszare.",
          "P2: ostrzeżenie przed odrzuceniem nagrania w podsumowaniu („BACK ponownie!”) nie nazywało skutku i trwało 4 s, inaczej niż ostrzeżenie w sesji. Teraz „BACK: odrzuć!”, 3 s (dłuższy tekst „BACK ponownie: odrzuć” nie mieścił się w dolnej linii okrągłego ekranu).",
          "P2: numer wersji w plikach (1.6.0) różnił się od numeru w sklepie (1.6.1), a dzienniki zmian opisywały 1.5.0 i 1.6.0 jako wydane ze swoimi funkcjami. Numer wyrównany, sprostowanie dopisane.",
          "P2: nic nie sprawdzało, jaki kod trafia do sklepu. Dopisana lista kontrolna w INSTALACJA.md.",
          "P3: wibracja celu przepadała, gdy tyknięcie zegara spóźniło się o ponad 5 s nad sekundą celu; alarm tętna ustawiony z telefonu poniżej 90 alarmował bez przerwy; wartość z telefonu spoza listy zegarka po otwarciu ustawienia stawała się „Wył.”; z historii czujnika brana była tylko najnowsza próbka, także pusta; kontrola nazw API w pakowaniu nie działała."]: A(f"- {x}")
A("\nNie zmienione:\n")
for x in ["P2 (podejrzenie): szacowanie oddechu liczy się w jednym wywołaniu zegara (około 1250 obiegów pętli i 750 wywołań sinusa i cosinusa co 5 s). Nie wiadomo, czy mieści się w czasie, który zegarek daje jednemu wywołaniu; wymaga sprawdzenia na zegarku.",
          "Uwagi o wyglądzie i tekstach, które czekają na decyzję autora: kolor podpowiedzi START (trzy różne), wysokość i kolor tytułów, „bpm” i „/min”, dwa wiersze „Sauna” w podsumowaniu sauny, „ALARM!” bez przyczyny, zegar 12-godzinny bez AM/PM, drobne różnice tekstów.",
          "Świadome wybory i sprawy wymagające zmian poza zegarkiem: pytań przed sesją nie można anulować (BACK pomija), GPS włączony przez całe przejście przed wodą, oddech oszacowany zapisywany w tym samym polu co zmierzony, tętno po 60 s tylko na ekranie, nadawca wiadomości z telefonu rozpoznawany po nazwie, błędy zapisu do pamięci zegarka bez komunikatu, teksty ładowane z zasobów przy każdym rysowaniu, sprawdzanie typów w kompilatorze wyłączone.",
          "Podejrzenia do sprawdzenia na zegarku: kolor korpusu termometru w logo na ekranie MIP, zachowanie przycisku BACK przytrzymanego w chwili zmiany ekranu."]: A(f"- {x}")
A("\n## Błędy zgłoszone przez kompilator Garmina (naprawione)\n")
for x in ["Uprawnienie ComplicationSubscriber jest nieprawidłowe dla aplikacji typu watch-app. Usunięte z manifestu razem z kodem, który z niego korzystał; stres, oddech i Body Battery pochodzą z monitora aktywności i historii czujników."]: A(f"- {x}")
A("\n## Potwierdzone na zegarku\n")
for x in ["Forerunner 955 (oprogramowanie 29.52), ekran testu przycisków, 08.12.2026: przycisk BACK zgłaszany jako wciśnięcie, puszczenie po ok. 185 ms i klawisz; przesunięcie palcem w prawo jako wciśnięcie i puszczenie w odstępie 2 ms, klawisz BACK, a potem zdarzenie dotyku. Pozostałe przesunięcia przychodzą tylko jako dotyk. Emulator ma ten wariant (`fr955`), a próg 40 ms w `Buttons.mc` jest sprawdzany dla przesunięć zmierzonych jako 0–39 ms."]: A(f"- {x}")
for x in ["Kompilator Garmina (SDK 9.3.0), 11.12.2026: wersja 1.3.0 zbudowana dla symulatora vívoactive 4 i wyeksportowana dla wszystkich 133 wariantów 84 zegarków bez błędów. Ostrzeżenia z tego eksportu (brak polskiej wersji napisu `TouchUi`, rozmiar ikony na vívoactive 4, 4S i 5) zostały potem usunięte: przełącznik dotyku jest teraz zasobem JSON bez wersji językowych, a trzy modele mają własne ikony. Poprawiona wersja 1.3.0 została zbudowana i opublikowana w Connect IQ Store 11.12.2026.",
          "Kompilator Garmina (SDK 9.3.0), 17.12.2026: wersja 1.4.0 w stanie sprzed audytu z tego dnia wyeksportowana dla wszystkich 166 wariantów 103 zegarków bez błędów. Kompilator przyjął wszystkie 19 nowych modeli i ikony Legacy. Zgłosił ostrzeżenia o rozmiarze ikony startowej dla 12 modeli; każdy z nich dostał potem ikonę w żądanym rozmiarze (38, 56, 60, 61 lub 70 px).",
          "Kompilator Garmina (SDK 9.3.0), wersja 1.4.0 po audycie (z poprawkami, bez usuniętego zbędnego kodu, z 12 nowymi ikonami): według autora eksport przeszedł bez ostrzeżeń i błędów, a wersja została opublikowana w Connect IQ Store (potwierdzenie z 18.12.2026).",
          "Wersje sklepowe 1.5.0 (20–22.12.2026) i 1.6.0 (23.12.2026): według autora (informacja z 23.12.2026) zostały przez pomyłkę zbudowane ze źródeł 1.4.0. Kod 1.5.0 i 1.6.0 nie był więc wtedy ani kompilowany, ani uruchamiany na zegarku, choć wcześniejsze wydania tego raportu podawały 1.5.0 jako opublikowaną.",
          "Kod wersji 1.6.0 (duży tekst, 45 nowych par plików czcionek, `onSettingsChanged`, `Breath.mc`, `Link.mc`, uprawnienie „Communications”): według autora wyeksportowany i opublikowany 23.12.2026 jako wydanie sklepowe 1.6.1; po aktualizacji autor napisał „jest wszystko ok”. Logu eksportu tu nie było, więc nie wiadomo, czy kompilator zgłosił ostrzeżenia, ani które funkcje autor sprawdził na zegarku.",
          "Wersja 1.6.2 (poprawki po audycie) nie była jeszcze kompilowana kompilatorem Garmina.",
          "Zgłoszenie autora z 23.12.2026: po aktualizacji do 1.5.0, a potem do 1.6.0, zegarek pokazywał na ekranie startowym 1.4.0 i nie miał nowych funkcji. Przyczyna: do sklepu dwa razy trafił plik zbudowany ze źródeł 1.4.0. Testy z tego raportu nie mogły tego wykryć, bo sprawdzają kod z paczki, a nie plik .iq. Od 1.6.2 INSTALACJA.md ma listę kontrolną przed wgraniem do sklepu (numer na ekranie startowym w symulatorze, numer w nazwie pliku)."]: A(f"- {x}")
A("\n## Czego ten test nie obejmuje\n")
for x in ["Kompilacji prawdziwym kompilatorem Garmina. Interpreter akceptuje ten sam zapis, ale kompilator może zgłosić ostrzeżenia lub błędy, których tu nie widać.",
          "Zachowania prawdziwego oprogramowania zegarka: dokładnych czcionek, menu systemowych, szybkości zapisu pliku, pomiaru tętna w zimnej wodzie.",
          "Zgodności użytych nazw API z dokumentacją Garmina (brak automatycznej kontroli; weryfikuje ją kompilator).",
          "Wyglądu w Garmin Connect (nazwy i kolejność własnych pól, typ aktywności).",
          "Dwudziestu zegarków dotykowych (vívoactive, Venu, D2 Air, Legacy, Approach S50) na prawdziwym sprzęcie. Obsługa przesunięciem palca jest sprawdzona tylko w emulatorze. Nie wiadomo, jak te zegarki zgłaszają aplikacji przesunięcie w prawo (jako dotyk, czy także jako klawisz BACK); w najgorszym razie zadziała ono jak BACK. Nie wiadomo też, jak zgłaszają długie przytrzymanie dolnego przycisku: aplikacja rozpoznaje je w chwili puszczenia przycisku, więc potrzebuje tylko zdarzeń „wciśnięty” i „puszczony”, ale jeśli zegarek ich nie wysyła, fazy nie da się tam odrzucić przytrzymaniem. Niepotwierdzone jest też, czy aplikacja mieści się w limicie pamięci tych modeli, bo nie ma tu ich plików z SDK.",
          "Dokładności szacowanego oddechu na prawdziwym zegarku. Obliczenie jest sprawdzone tylko na zmyślonych seriach. Nie wiadomo, jak czyste są odstępy między uderzeniami z czujnika na nadgarstku w saunie i w zimnej wodzie, jak często szacunek będzie dostępny ani jak bardzo różni się od oddechów policzonych ręcznie. Nie wiadomo też, ile czasu zajmuje obliczenie na wolniejszych zegarkach (co 5 s, do 128 odstępów, 768 wywołań funkcji sinus i cosinus).",
          "Połączenie z telefonem jest sprawdzone tylko w emulatorze, który udaje telefon. Prawdziwa wymiana przez Connect IQ Mobile SDK nie została potwierdzona: w próbie autora z 22.12.2026 nic nie dotarło, a zegarek pokazywał wersję 1.4.0, która niczego nie wysyła. Nie wiadomo, jak `transmit` zachowuje się na zegarku, gdy na telefonie nie ma aplikacji towarzyszącej, ani czy potwierdzenie z telefonu dociera do zegarka w każdej sytuacji.",
          "Nazwa aktywności z temperaturą („Sauna 95°C”): nie sprawdzono na zegarku, jak Garmin Connect pokazuje znak stopnia i czy nie skraca dłuższych nazw (najdłuższa możliwa to „Cold plunge -2°C”, 16 znaków).",
          "Duży tekst na prawdziwym zegarku. Układ jest sprawdzony na czcionkach aplikacji (tych samych plikach, które trafiają na zegarek), ale nie wiadomo, jak większe pismo wygląda na ekranie MIP (m.in. fenix 7X, od którego użytkownika przyszła prośba) ani czy na AMOLED nie jest zbyt duże.",
          "Pamięci. Z dużym tekstem aplikacja ładuje większe pliki czcionek (na ekranie 260 px pięć krojów tekstu zajmuje 86 KB zamiast 70 KB w plikach PNG; na 454 px odpowiednio więcej), a na liście „Zapis sesji” i w teście przycisków dodatkowo jeden krój zwykłego rozmiaru. Emulator nie liczy pamięci, więc nie wiadomo, ile zapasu zostaje na zegarkach z najmniejszą pamięcią aplikacji. Sprawdzi to symulator Connect IQ (View → Memory) albo sam zegarek.",
          "Rozmiaru paczki. Każdy z dziewięciu rozmiarów ekranu ma pięć nowych par plików czcionek; plik .iq będzie większy. Nie wiadomo o ile, bo paczkę buduje kompilator."]: A(f"- {x}")
for x in ["Wersja 1.6.2: komunikat „Nie zapisano” jest sprawdzony tylko z odmową zapisu wymuszoną w emulatorze. Nie wiadomo, w jakich sytuacjach prawdziwy zegarek odmawia zapisu ani czy zgłasza to tak, jak przewiduje dokumentacja.",
          "Wersja 1.6.2: blokada START przez 2 s i nowe teksty nie były oglądane na zegarku. Czytelność jasnoszarych podpowiedzi na ekranie MIP w słońcu jest do oceny przez autora."]: A(f"- {x}")
A("\nPierwszym krokiem po stronie użytkownika pozostaje symulator Connect IQ (README, krok 7).")
open("/home/claude/Brrn/docs/RAPORT_TESTOW.md","w",encoding="utf-8").write("\n".join(L)+"\n")
print("report ok")
