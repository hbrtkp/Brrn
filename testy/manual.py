"""Builds the illustrated user manuals (PL and EN) as PDF files.
Screens come from shots_png/<lang>/, i.e. from the real app code, so the manual
is regenerated together with the app."""
import sys, math
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import simpleSplit, ImageReader
from reportlab.lib.colors import HexColor

FD = "/mnt/skills/examples/canvas-design/canvas-fonts/"
EMU = "/home/claude/emu/"
pdfmetrics.registerFont(TTFont("R", FD + "Outfit-Regular.ttf")); pdfmetrics.registerFont(TTFont("B", FD + "Outfit-Bold.ttf")); pdfmetrics.registerFont(TTFont("M", FD + "DMMono-Regular.ttf"))
INK = HexColor("#1E2024"); GRAY = HexColor("#6B7078"); ICE = HexColor("#2B86C5"); HEAT = HexColor("#D9730D"); LINE = HexColor("#D9DBDF"); RED = HexColor("#D23B3B"); PAPER = HexColor("#F8F8F6")
VERSION = open("/home/claude/Brrn/VERSION").read().strip()
W, H = A4; MX = 46

T = {
 "pl": {
  "file": "Brrn_instrukcja_PL.pdf", "sub": "Instrukcja obsługi · morsowanie, sauna i sesje (sauna + woda) na zegarkach Garmin fēnix, MARQ, epix, tactix, quatix, Enduro, Descent, D2, Approach, Forerunner, Instinct AMOLED, vívoactive i Venu", "page": "strona", "author": "Wersja {v} · Autor: Hubert Kapuściński · © 2026 Hubert Kapuściński",
  "p1": ["Do czego służy aplikacja", "Brrn mierzy czas w zimnej wodzie i w saunie, pilnuje celu, pokazuje pracę serca i zapisuje każdą sesję do Garmin Connect. Ma trzy tryby:"],
  "modes": [("Morsowanie", "jedno wejście do wody, zapis jako aktywność „Morsowanie”.", ICE), ("Sauna", "jedno wejście do sauny, zapis jako aktywność „Sauna”.", HEAT), ("Sesja", "rundy sauna → woda; przejścia między nimi nie są liczone.", INK)],
  "btn_h": "Przyciski zegarka",
  "btn": [("START", "następny krok: wybierz, wchodzę, wychodzę, zapisz"), ("BACK", "w pytaniach: pomiń · w sesji: dwa razy, żeby zakończyć; przytrzymany 1,5 s: odrzuć bieżącą fazę; przy alarmie: wycisz · w menu: wróć"), ("UP / DOWN", "przewijanie menu i zmiana wartości · w sesji: kolejne ekrany z danymi"), ("LIGHT", "podświetlenie; obsługuje je sam zegarek, aplikacja go nie zmienia"), ("dotyk", "na zegarkach z pięcioma przyciskami wyłączony (mokre palce, krople wody)"), ("zegarki dotykowe", "vívoactive, Venu, D2 Air, Legacy, Approach S50 · zamiast UP / DOWN: przesunięcie palca w dół / w górę · stuknięcia nic nie robią · odrzucenie fazy: przytrzymaj BACK")],
  "p2h": "1. Przed wejściem", "p2": [
   ("home", "Uruchom aplikację", "Po 3 sekundach menu otwiera się samo; START otwiera je od razu."),
   ("menu", "Wybierz tryb", "Wybrana pozycja jest większa, między strzałkami. UP/DOWN przewija, START wybiera. W menu są też statystyki i ustawienia."),
   ("q_water", "Temperatura wody", "Aplikacja podpowiada ostatnio wpisaną wartość. UP/DOWN zmienia, START zatwierdza, BACK pomija pytanie."),
   ("q_type", "Rodzaj akwenu", "Lista w kolejności alfabetycznej. Też podpowiada ostatni wybór i też można ją pominąć."),
   ("q_sauna", "Temperatura i typ sauny", "Temperatura co 1°C, potem typ sauny z listy (Sucha, Parowa, Infrared i inne). W sesji o typ aplikacja pyta przed każdą sauną."),
   ("ready_cold", "Gotowy", "Widać cel i tętno. Przy morsowaniu zegarek szuka GPS, żeby zapisać miejsce. START = wchodzę. BACK = powrót do menu.")],
  "skip": "Nie znasz temperatury? Naciśnij BACK. Na ekranie sesji pojawi się wtedy odczyt z termometru zegarka, oznaczony „~”. To wartość orientacyjna: zegarek leży na nadgarstku, więc pokazuje cieplej niż woda i reaguje powoli. Pominięta temperatura nie trafia do Garmin Connect.",
  "p3h": "2. W trakcie", "anno": [("Symbol fazy", "płatek = woda, fale = sauna; kolor ekranu mówi to samo"), ("Stoper", "czas bieżącej fazy; liczy dalej także po celu"), ("Cel", "po przekroczeniu pokazuje nadwyżkę, np. „cel 3:00  +1:27”"), ("Wykres tętna", "linia od pierwszego START do teraz; biała kropka to chwila obecna"), ("Tętno", "z nadgarstka lub z pasa piersiowego"), ("Temperatura", "wpisana przez Ciebie albo odczyt zegarka z „~”"), ("Pierścień", "postęp do celu; strzałka na końcu pokazuje kierunek")],
  "p3b": [("over", "Po osiągnięciu celu", "Podwójna wibracja, ekran zapala się na kilka sekund. Pierścień zostaje pełny, a czas ponad cel rośnie na nim jako zielony drugi obieg. Po dwukrotności celu cały pierścień jest zielony. Fazę kończy dopiero START."),
          ("cold_watch", "Bez wpisanej temperatury", "Znak „~” oznacza odczyt z zegarka. Gdy zegarek nie ma odczytu, zostaje samo tętno."),
          ("cold_nogoal", "Bez celu", "Gdy cel jest wyłączony w ustawieniach, zostaje sam stoper, bez pierścienia postępu.")],
  "chart": "Kolor linii tętna zależy od tego, jak wysoko jest tętno względem Twojego tętna maksymalnego z profilu Garmina: niebieski poniżej 50%, zielony do 60%, żółty do 70%, pomarańczowy do 80%, czerwony powyżej.",
  "pdh": "3. Ekrany z danymi", "pdi": "W trakcie fazy i przejścia przyciski UP/DOWN przełączają cztery ekrany w kółko. START działa z każdego z nich.",
  "pd": [("cold", "1 · Główny", "Stoper, cel, wykres tętna, tętno i temperatura."),
         ("page_time", "2 · Czas", "Duży zegar, czas całej sesji, czas fazy, tętno bieżące, tętno minimalne i maksymalne tej fazy, zmienność tętna."),
         ("page_sofar", "3 · Sesja", "Ile wejść i ile czasu w saunie i w wodzie, tętno, pozostałe rundy."),
         ("page_body", "4 · Ciało", "Tętno, zmienność, oddech, stres i Body Battery (wartość z początku sesji → teraz).")],
  "hr_h": "Co znaczą dane", "hr": [
   ("CZAS", None),
   ("Godzina", "aktualny czas, duże cyfry na górze strony (12- lub 24-godzinny, jak w zegarku)"),
   ("Czas sesji", "czas od pierwszego START do teraz, razem z przejściami"),
   ("Mors / Sauna", "czas bieżącej fazy; na przejściu w tym miejscu jest czas przejścia"),
   ("Tętno", "tętno w tej chwili, uderzenia na minutę"),
   ("Faza min/max", "najniższe i najwyższe tętno od początku bieżącej fazy"),
   ("Zmienność", "zmienność tętna (RMSSD) z ostatnich ok. 30–40 uderzeń, w milisekundach; im większa, tym spokojniejsza praca serca. Wymaga odstępów między uderzeniami: z pasem piersiowym są pewne, z nadgarstka zegarek może ich nie podawać (wtedy „--”)"),
   ("SESJA", None),
   ("Sauna / Mors", "ile razy weszłeś do sauny i do wody w tej aktywności i łączny czas każdego rodzaju, np. „2 x 24:10”"),
   ("Tętno min/max", "najniższe tętno w wodzie / najwyższe w saunie od początku; w samym morsowaniu tylko min, w samej saunie tylko max"),
   ("Pozostało rund", "tylko w sesji z limitem rund: ile rund jeszcze się nie zaczęło"),
   ("Czas sesji, Godzina", "jak na stronie CZAS"),
   ("CIAŁO", None),
   ("Tętno", "tętno w tej chwili"),
   ("Zmienność", "jak na stronie CZAS"),
   ("Oddech", "oddechy na minutę z zegarka; ze znakiem „~” szacunek aplikacji z odstępów między uderzeniami serca"),
   ("Stres", "poziom stresu 0–100, liczony przez zegarek"),
   ("Body Battery", "energia 0–100: wartość z początku sesji → teraz. Stres zegarek zwykle wstrzymuje podczas nagrywania aktywności; wtedy widać „--”"),
   ("PODSUMOWANIE", None),
   ("Mors / Sauna", "liczba wejść i łączny czas każdego rodzaju w tej aktywności"),
   ("Tętno min / max", "najniższe tętno w wodzie i najwyższe w saunie"),
   ("Woda / sauna", "temperatury wpisane przed sesją (wiersz pojawia się tylko, gdy je podałeś)"),
   ("Uspokojenie", "po ilu sekundach od wejścia do wody tętno spadło o 10 uderzeń poniżej szczytu z pierwszych 90 sekund; „--”, gdy tętno nie podskoczyło po wejściu"),
   ("Tętno po 60 s", "tętno zmierzone minutę po wyjściu z ostatniej fazy; w trakcie odliczania „…”, gdy pomiar pominięto „--”"),
   ("Body Battery", "wartość przed sesją → po sesji"),
   ("Zapisano: N", "w sesji z osobnymi aktywnościami: ile aktywności już trafiło do Garmin Connect"),
  ],
  "p4h": "4. Sesja (sauna i woda na zmianę)", "p4": [
   ("ready_contrast", "Plan sesji", "Cele obu faz i liczba rund pochodzą z ustawień. Pierwsza faza to sauna, chyba że w ustawieniu „Sesja zaczyna od” wybierzesz morsowanie. Przy „Bez limitu” rund fazy powtarzają się, aż zakończysz sesję dwukrotnym BACK."),
   ("round", "Runda", "U góry numer rundy, a pod nim pasek wszystkich faz: pomarańczowe to sauna, niebieskie to woda."),
   ("trans_busy", "Przejście: zapis", "Po wyjściu zegarek przez około 3 sekundy zapisuje aktywność. W tym czasie START nie działa."),
   ("trans", "Przejście", "Czas przejścia nie jest liczony do żadnej fazy. Pasek „po wyjściu” odlicza minutę pomiaru tętna. Naciśnij START dopiero, gdy wejdziesz do wody lub sauny.")],
  "save_h": "Ustawienie „Zapis sesji”", "save": "Zegarek potrafi nagrywać tylko jedną aktywność naraz, dlatego to ustawienie decyduje, ile aktywności powstaje z jednej sesji. „Osobne aktywności” (domyślnie): każda faza to osobna aktywność w Garmin Connect, więc jedna runda daje „Saunę” i „Morsowanie”, a trzy rundy sześć aktywności; każda ma własne pola i wykresy. „Jedna aktywność”: cała sesja to jedna aktywność „Sauna” z okrążeniem na każdą fazę (nazwa fazy w danych okrążenia), z łącznym czasem w wodzie i w saunie w polach aktywności. Pierwszy sposób lepiej pokazuje każdą fazę osobno, drugi daje jeden wpis w dzienniku.",
  "sum_note": ("Odliczanie", "przez minutę po wyjściu zielony pierścień odlicza pomiar tętna; START zapisuje od razu (pomija pomiar), BACK ×2 odrzuca"), "p5h": "5. Zakończenie", "p5": [
   ("cold_back", "Koniec przed czasem", "Pierwsze BACK pokazuje czerwone ostrzeżenie. Drugie BACK w ciągu 3 sekund kończy całą sesję. Przytrzymanie BACK przez 1,5 s (albo UP przy ostrzeżeniu) odrzuca bieżącą fazę: nie trafia ona do Garmin Connect ani do statystyk; w sesji zaczyna się od nowa, w morsowaniu i saunie wracasz do menu."),
   ("feel", "Samopoczucie", "Ocena od 1 do 5, po każdej fazie (sesja z osobnymi aktywnościami) albo po całości. BACK pomija."),
   ("sum_save", "Podsumowanie", "Przez minutę po wyjściu zielony pierścień odlicza pomiar tętna, a wiersz „Tętno po 60 s” uzupełnia się sam. START zapisuje od razu (pomija pomiar), BACK ×2 odrzuca."),
   ("sum_back", "Odrzucenie", "BACK dwa razy odrzuca aktywność. Dotyczy trybów, w których zapis następuje dopiero tutaj."),
   ("sum_done", "Sesja: już zapisane", "W sesji z osobnymi aktywnościami fazy zapisują się na bieżąco. START zamyka podsumowanie.")],
  "p6h": "6. Ustawienia i alerty", "set_i": "Menu → Ustawienia. START otwiera wybraną pozycję na osobnym ekranie: UP/DOWN zmienia wartość (cele i alarmy co 1 minutę, alarm tętna wyłączony albo 90–220 co 5 uderzeń, listy słów dla pozostałych), START zapisuje, BACK wraca bez zmiany. Ustawienia są pamiętane między uruchomieniami.",
  "set": [("Cel: morsowanie", "10:00", "dowolna liczba minut; 0 = sesja bez celu, sam stoper"), ("Cel: sauna", "15:00", "dowolna liczba minut; 0 = sesja bez celu"), ("Rundy sesji", "3", "0 = bez limitu, fazy powtarzają się do BACK ×2"), ("Sesja zaczyna od", "sauny", "sauny albo morsowania; od tej fazy zaczyna się każda runda"), ("Zapis sesji", "osobne", "osobne aktywności albo jedna aktywność (opis niżej)"), ("Temp. w nazwie", "Wył.", "temperatura w nazwie aktywności, np. „Sauna 95°C”"), ("Wibracja co", "Wył.", "krótka wibracja co 30 s, 1, 2, 5, 10, 15, 20 lub 30 min"), ("Alarm: morsowanie", "Wył.", "alarm po zadanej liczbie minut w wodzie"), ("Alarm: sauna", "Wył.", "alarm po zadanej liczbie minut w saunie"), ("Alarm: sauna (tętno)", "Wył.", "alarm, gdy tętno przekroczy próg"), ("Prowadzenie oddechu", "Wył.", "4 s wdech, 6 s wydech po wejściu do wody"), ("Punkt GPS", "Wł.", "zapis miejsca morsowania"), ("Temp. każdej sauny", "Wył.", "w sesji pytanie przed każdą sauną; BACK = ta sauna bez temperatury"), ("Duży tekst", "Wył.", "wszystkie napisy większe o około jedną piątą")],
  "set_cols": ("Ustawienie", "Domyślnie", "Co robi"),
  "p6b": [("settings", "Ustawienia", "Aktualna wartość jest pod nazwą, na niebiesko."), ("breath", "Prowadzenie oddechu", "Napis WDECH / WYDECH i wibracje: krótka na wdech, długa na wydech."), ("limit", "Alarm", "Czerwony pierścień, napis ALARM!, zapalony ekran i mocna wibracja co 10 sekund. BACK wycisza alarm do końca fazy.")],
  "p7h": "7. Statystyki i Garmin Connect", "stats": ("stats", "Statystyki", "Sezon trwa od 1 lipca do 30 czerwca. UP/DOWN przełącza między sezonami, które są w historii aplikacji. Pozycje: wejścia do wody i do sauny (sesja liczy się jako jedno wejście każdego rodzaju), czas w wodzie i w saunie, rekord wody i rekord sauny."),
  "gc_h": "Co trafia do Garmin Connect", "gc": ["Garmin nie ma typu aktywności „sauna” ani „morsowanie”, więc sesje zapisują się jako typ „Inne” z własną nazwą „Morsowanie” lub „Sauna”.", "Pola i wykresy aplikacji (sekcja „Connect IQ” w aktywności) Garmin Connect pokazuje tylko dla aplikacji zainstalowanych ze sklepu Connect IQ, także w wersji beta. Przy aplikacji wgranej kablem ta sekcja jest pusta, choć dane są w pliku aktywności.", "Pola aktywności: temperatura wody i sauny, akwen, typ sauny, tętno minimalne, czas uspokojenia, samopoczucie, średnia zmienność, średni oddech i stres, Body Battery przed i po.", "Wykresy: zmienność tętna, oddech i stres (jeśli zegarek je podaje).", "Dane okrążenia przy morsowaniu: temperatura powietrza, odczuwalna, wiatr i wilgotność z prognozy w zegarku. W sesji zapisanej jako jedna aktywność jest tam też typ sauny.", "Morsowanie ma punkt GPS, jeśli zegarek złapał sygnał przed wejściem."],
  "safe_h": "Ważne", "safe": ["Aplikacja jest stoperem i dziennikiem. Nie zastępuje rozsądku ani drugiej osoby przy wodzie.", "Aplikacja reaguje tylko na przyciski. Dotknięcia i przesunięcia palcem po ekranie są ignorowane, żeby pot, woda albo ręcznik nie kończyły fazy ani sesji.", "Jeśli aplikacja zamknie się w trakcie sesji (np. zegarek zostanie zdjęty z ręki), zapisze to, co zdążyło się nagrać, a ukończone fazy trafią do statystyk.", "Tętno z nadgarstka w zimnej wodzie bywa niedokładne. Pas piersiowy mierzy lepiej.", "Limity czasu i tętna są domyślnie wyłączone. Włącz je, jeśli chcesz, żeby zegarek się upominał.", "Pogoda pochodzi z telefonu, więc może być nieaktualna albo niedostępna."],
  "foot": "Ekrany w tej instrukcji są rysowane z kodu aplikacji, w kroju pisma, którego aplikacja używa na zegarku.", "coffee": "Jeśli aplikacja Ci się podoba i chcesz podziękować, możesz postawić mi kawę:",
 },
 "en": {
  "file": "Brrn_manual_EN.pdf", "sub": "User manual · cold plunge, sauna and sessions (sauna + water) on Garmin fēnix, MARQ, epix, tactix, quatix, Enduro, Descent, D2, Approach, Forerunner, Instinct AMOLED, vívoactive and Venu watches", "page": "page", "author": "Version {v} · Author: Hubert Kapuściński · © 2026 Hubert Kapuściński",
  "p1": ["What the app is for", "Brrn times your stay in cold water and in the sauna, watches your goal, shows how your heart is working and saves every session to Garmin Connect. It has three modes:"],
  "modes": [("Cold plunge", "one stay in the water, saved as a “Cold plunge” activity.", ICE), ("Sauna", "one stay in the sauna, saved as a “Sauna” activity.", HEAT), ("Session", "rounds of sauna → water; the walk between them is not counted.", INK)],
  "btn_h": "Watch buttons",
  "btn": [("START", "next step: choose, I’m in, I’m out, save"), ("BACK", "in questions: skip · in a session: twice to finish; held for 1.5 s: discard the current phase; during an alarm: silence it · in menus: go back"), ("UP / DOWN", "scroll menus and change values · in a session: more data screens"), ("LIGHT", "backlight; handled by the watch itself, the app does not change it"), ("touch", "switched off on five-button watches (wet fingers, water drops)"), ("touch watches", "vívoactive, Venu, D2 Air, Legacy, Approach S50 · instead of UP / DOWN: swipe down / up · taps do nothing · to discard a phase hold BACK")],
  "p2h": "1. Before you go in", "p2": [
   ("home", "Open the app", "The menu opens by itself after 3 seconds; START opens it at once."),
   ("menu", "Pick a mode", "The chosen entry is larger, between the arrows. UP/DOWN scrolls, START selects. The menu also holds stats and settings."),
   ("q_water", "Water temperature", "The app suggests the last value you entered. UP/DOWN changes it, START confirms, BACK skips the question."),
   ("q_type", "Water type", "The last choice is suggested here too, and this question can also be skipped."),
   ("q_sauna", "Sauna temperature and type", "Temperature in steps of 1°C, then the sauna type from a list (Finnish, Steam, Infrared and more). In a session the type is asked before every sauna."),
   ("ready_cold", "Ready", "You see the goal and your heart rate. For a plunge the watch looks for GPS to save the place. START = I’m in. BACK = back to the menu.")],
  "skip": "Don’t know the temperature? Press BACK. The session screen then shows the reading of the watch’s own thermometer, marked “~”. It is a rough value: the watch sits on your wrist, so it reads warmer than the water and reacts slowly. A skipped temperature is not sent to Garmin Connect.",
  "p3h": "2. During a phase", "anno": [("Phase symbol", "snowflake = water, waves = sauna; the screen colour says the same"), ("Timer", "time in the current phase; keeps counting past the goal"), ("Goal", "once passed it shows the overtime, e.g. “goal 3:00  +1:27”"), ("Heart-rate chart", "a line from the first START until now; the white dot is the present"), ("Heart rate", "from the wrist or from a chest strap"), ("Temperature", "the value you entered, or the watch reading with “~”"), ("Ring", "progress towards the goal; the arrow shows the direction")],
  "p3b": [("over", "After reaching the goal", "A double vibration, and the screen lights up for a few seconds. The ring stays full and the time past the goal grows on it as a green second lap. After twice the goal the whole ring is green. Only START ends the phase."),
          ("cold_watch", "No temperature entered", "“~” marks the watch’s own reading. If the watch has no reading, only the heart rate is shown."),
          ("cold_nogoal", "No goal", "With the goal switched off in the settings only the timer remains, without a progress ring.")],
  "chart": "The colour of the heart-rate line depends on how high your heart rate is compared with the maximum heart rate in your Garmin profile: blue below 50%, green up to 60%, yellow up to 70%, orange up to 80%, red above.",
  "pdh": "3. Data screens", "pdi": "During a phase and a transition UP/DOWN cycles through four screens. START works from any of them.",
  "pd": [("cold", "1 · Main", "Timer, goal, heart-rate chart, heart rate and temperature."),
         ("page_time", "2 · Time", "A large clock, the time of the whole session, the phase time, the current heart rate, the lowest and highest heart rate of this phase, heart-rate variability."),
         ("page_sofar", "3 · Session", "How many stays and how much time in the sauna and in the water, heart rate, rounds left."),
         ("page_body", "4 · Body", "Heart rate, variability, breathing, stress and Body Battery (value at the start → now).")],
  "hr_h": "What the figures mean", "hr": [
   ("TIME", None),
   ("Time of day", "the current time, large digits at the top (12- or 24-hour, as set on the watch)"),
   ("Session time", "time since the first START, transitions included"),
   ("Plunge / Sauna", "time in the current phase; during a transition this row shows the transition time"),
   ("Heart rate", "your heart rate right now, beats per minute"),
   ("Phase min/max", "the lowest and highest heart rate since the current phase began"),
   ("HRV", "heart-rate variability (RMSSD) of the last 30–40 beats, in milliseconds; the higher, the calmer the heart. Needs beat-to-beat intervals: reliable with a chest strap, the wrist sensor may not deliver them (then “--”)"),
   ("SESSION", None),
   ("Sauna / Plunge", "how many times you entered the sauna and the water in this activity and the total time of each, e.g. “2 x 24:10”"),
   ("HR min/max", "the lowest heart rate in the water / the highest in the sauna so far; only min in a plunge, only max in a sauna"),
   ("Rounds left", "only in a session with a round limit: rounds that have not started yet"),
   ("Session time, Time", "as on the TIME page"),
   ("BODY", None),
   ("Heart rate", "your heart rate right now"),
   ("HRV", "as on the TIME page"),
   ("Breathing", "breaths per minute from the watch; with “~” the app’s own estimate from the time between heart beats"),
   ("Stress", "stress level 0–100, computed by the watch"),
   ("Body Battery", "energy 0–100: value at the start of the session → now. The watch usually pauses stress while recording an activity; then “--” is shown"),
   ("SUMMARY", None),
   ("Plunge / Sauna", "number of entries and total time of each kind in this activity"),
   ("HR min / max", "the lowest heart rate in the water and the highest in the sauna"),
   ("Water / sauna", "temperatures entered before the session (the row appears only when you gave them)"),
   ("Settle time", "how many seconds after entering the water your heart rate dropped 10 beats below its peak of the first 90 seconds; “--” when it did not rise after entering"),
   ("HR after 60 s", "heart rate one minute after leaving the last phase; “…” during the countdown, “--” when the measurement was skipped"),
   ("Body Battery", "value before the session → after it"),
   ("Saved: N", "in a session with separate activities: how many activities have already gone to Garmin Connect"),
  ],
  "p4h": "4. Session (sauna and water in turns)", "p4": [
   ("ready_contrast", "Session plan", "Both goals and the number of rounds come from the settings. The first phase is the sauna, unless you choose the cold plunge in “Session starts with”. With “No limit” the phases repeat until you end the session with BACK twice."),
   ("round", "A round", "The round number is at the top with a bar of all phases under it: orange is sauna, blue is water."),
   ("trans_busy", "Transition: saving", "After you leave, the watch needs about 3 seconds to save the activity. START is ignored meanwhile."),
   ("trans", "Transition", "The walk is not counted in either phase. The “after exit” bar counts down the one-minute heart-rate measurement. Press START only when you are in the water or in the sauna.")],
  "save_h": "The “Session saving” setting", "save": "The watch can record only one activity at a time, so this setting decides how many activities one session produces. “Separate activities” (default): every phase is its own activity in Garmin Connect, so one round gives a “Sauna” and a “Cold plunge”, and three rounds give six activities, each with its own fields and charts. “One activity”: the whole session is one “Sauna” activity with a lap per phase (the phase name is in the lap data) and the total time in water and in the sauna in the activity fields. The first way shows every phase on its own, the second gives one entry in your log.",
  "sum_note": ("Countdown", "for a minute after leaving a green ring counts down the heart-rate measurement; START saves at once (skips it), BACK twice discards"), "p5h": "5. Finishing", "p5": [
   ("cold_back", "Ending early", "The first BACK shows a red warning. A second BACK within 3 seconds ends the whole session. Holding BACK for 1.5 s (or UP while the warning is shown) discards the current phase: it goes neither to Garmin Connect nor to the stats; in a session it starts again, in the plunge and sauna modes you return to the menu."),
   ("feel", "Feeling", "A rating from 1 to 5, after each phase (session with separate activities) or after the whole activity. BACK skips it."),
   ("sum_save", "Summary", "For a minute after leaving, a green ring counts down the heart-rate measurement and the “HR after 60 s” row fills in by itself. START saves at once (skips the measurement), BACK twice discards."),
   ("sum_back", "Discarding", "BACK twice discards the activity. This applies to the modes that save only at this point."),
   ("sum_done", "Session: already saved", "In a session with separate activities the phases are saved as you go. START closes the summary.")],
  "p6h": "6. Settings and alerts", "set_i": "Menu → Settings. START opens the chosen entry on its own screen: UP/DOWN changes the value (goals and alarms in 1-minute steps, the heart-rate alarm off or 90–220 in steps of 5, word lists for the rest), START saves, BACK returns without a change. Settings are remembered between launches.",
  "set": [("Plunge goal", "10:00", "any number of minutes; 0 = no goal, timer only"), ("Sauna goal", "15:00", "any number of minutes; 0 = a session without a goal"), ("Session rounds", "3", "0 = no limit, phases repeat until BACK ×2"), ("Session starts with", "sauna", "sauna or cold plunge; every round starts with this phase"), ("Session saving", "separate", "separate activities or one activity (see section 4)"), ("Temp. in name", "Off", "temperature in the activity name, e.g. “Sauna 95°C”"), ("Interval vibration", "Off", "a short buzz every 30 s, 1, 2, 5, 10, 15, 20 or 30 min"), ("Plunge alarm", "Off", "alarm after the set minutes in the water"), ("Sauna alarm", "Off", "alarm after the set minutes in the sauna"), ("Sauna alarm (HR)", "Off", "alarm when the heart rate passes the threshold"), ("Breathing guide", "Off", "4 s in, 6 s out after entering the water"), ("GPS point", "On", "saves the place of the plunge"), ("Temp. per sauna", "Off", "in a session asks before every sauna; BACK = no temperature for that sauna"), ("Large text", "Off", "all text about one fifth larger")],
  "set_cols": ("Setting", "Default", "What it does"),
  "p6b": [("settings", "Settings", "The current value is under the name, in blue."), ("breath", "Breathing guide", "INHALE / EXHALE on screen and vibrations: short for in, long for out."), ("limit", "Alarm", "A red ring, the word ALARM!, the screen lit and a strong vibration every 10 seconds. BACK silences the alarm until the end of the phase.")],
  "p7h": "7. Stats and Garmin Connect", "stats": ("stats", "Stats", "A season runs from 1 July to 30 June. UP/DOWN switches between the seasons in the app’s history. Rows: plunges and sauna entries (a session counts as one entry of each kind), time in water and in the sauna, plunge record and sauna record."),
  "gc_h": "What is sent to Garmin Connect", "gc": ["Garmin has no “sauna” or “cold plunge” activity type, so sessions are saved as type “Other” with their own name, e.g. “Cold plunge” or “Sauna”.", "Garmin Connect shows the app’s fields and charts (the “Connect IQ” section of an activity) only for apps installed from the Connect IQ Store, beta versions included. With an app copied by cable that section stays empty, although the data is in the activity file.", "Activity fields: water and sauna temperature, water type, sauna type, lowest heart rate, settle time, feeling, average HRV, average breathing and stress, Body Battery before and after.", "Charts: heart-rate variability, breathing and stress (if the watch provides them).", "Lap data of a plunge: air temperature, feels-like temperature, wind and humidity from the forecast in the watch. In a session saved as one activity the sauna type is there too.", "A plunge has a GPS point if the watch had a fix before you went in."],
  "safe_h": "Important", "safe": ["The app is a timer and a log. It does not replace good judgement or a second person by the water.", "The app reacts to buttons only. Taps and swipes on the screen are ignored, so that sweat, water or a towel cannot end a phase or the session.", "If the app closes during a session (e.g. the watch is taken off the wrist), it saves what has been recorded, and finished phases go to the statistics.", "Wrist heart rate in cold water can be inaccurate. A chest strap measures better.", "Time and heart-rate limits are off by default. Switch them on if you want the watch to remind you.", "Weather comes from the phone, so it can be out of date or missing."],
  "foot": "Screens in this manual are drawn from the app code, in the typeface the app uses on the watch.", "coffee": "If you like this app and want to say thanks, you can buy me a coffee:",
 },
}

def build(lang):
    t = T[lang]; out = sys.argv[1] if len(sys.argv) > 1 else "/mnt/user-data/outputs/"
    c = canvas.Canvas(out + t["file"], pagesize=A4); c.setTitle("Brrn - " + t["sub"]); c.setAuthor("Hubert Kapuściński")
    S = EMU + f"shots_png/{lang}/"
    state = {"page": 0}
    def page(head=None):
        if state["page"]: c.showPage()
        state["page"] += 1
        c.setFillColor(PAPER); c.rect(0, 0, W, H, stroke=0, fill=1)
        c.setFont("M", 8); c.setFillColor(GRAY); c.drawString(MX, 24, f"Brrn {VERSION} · © 2026 Hubert Kapuściński"); c.drawRightString(W - MX, 24, f"{t['page']} {state['page']}")
        y = H - 54
        if head:
            c.setFont("B", 22); c.setFillColor(INK); c.drawString(MX, y, head); c.setStrokeColor(LINE); c.setLineWidth(1); c.line(MX, y - 12, W - MX, y - 12); y -= 38
        return y
    def para(x, y, text, width, font="R", size=10, color=INK, lead=None):
        lead = lead or size * 1.42; c.setFont(font, size); c.setFillColor(color)
        for ln in simpleSplit(text, font, size, width): c.drawString(x, y, ln); y -= lead
        return y
    def shot(key, x, y, size):
        c.drawImage(ImageReader(S + key + ".png"), x, y - size, width=size, height=size, mask="auto")
    def badge(x, y, n, col=INK, r=8):
        c.setFillColor(col); c.circle(x, y, r, stroke=0, fill=1); c.setFillColor(HexColor("#FFFFFF")); c.setFont("B", r * 1.15); c.drawCentredString(x, y - r * 0.4, str(n))
    def cards(items, y, cols, size, start=1, numbered=True):
        cw = (W - 2 * MX) / cols; row_bottom = y
        for i, (key, head, body) in enumerate(items):
            col = i % cols; x = MX + col * cw
            if col == 0 and i: y = row_bottom - 14
            shot(key, x + (cw - size) / 2, y, size)
            ty = y - size - 4
            if numbered: badge(x + 12, ty - 3, start + i)
            hx = x + (26 if numbered else 4)
            hy = para(hx, ty - 7, head, cw - (hx - x) - 8, font="B", size=10.5, lead=12.5)
            by = para(x + 4, hy - 3.5, body, cw - 12, size=8.6, color=GRAY)
            row_bottom = by if col == 0 else min(row_bottom, by)
        return row_bottom
    def bullets(items, y, width=W - 2 * MX, x=MX, size=9.6):
        for it in items:
            c.setFillColor(GRAY); c.circle(x + 3, y + 3, 1.6, stroke=0, fill=1); y = para(x + 12, y, it, width - 12, size=size) - 3
        return y
    def subhead(y, text):
        c.setFont("B", 13); c.setFillColor(INK); c.drawString(MX, y, text); return y - 20
    def deflist(items, y, col=128):
        for name, desc in items:
            c.setFont("B", 10); c.setFillColor(INK); c.drawString(MX, y, name); y = para(MX + col, y, desc, W - 2 * MX - col, size=9.4, color=GRAY) - 5
        return y

    # ---------------- page 1: cover, modes, buttons ----------------
    y = page(); c.setFont("B", 46); c.setFillColor(INK); c.drawString(MX, H - 98, "Brrn"); y = para(MX, H - 124, t["sub"], W - 2 * MX, size=11.5, color=GRAY)
    y = para(MX, y - 2, t["author"].format(v=VERSION), W - 2 * MX, size=9, color=GRAY)
    c.setStrokeColor(LINE); c.line(MX, y - 2, W - MX, y - 2); y -= 30
    y = subhead(y, t["p1"][0]); y = para(MX, y, t["p1"][1], W - 2 * MX) - 8
    for name, desc, col in t["modes"]:
        c.setFillColor(col); c.roundRect(MX, y - 4, 5, 15, 2, stroke=0, fill=1); c.setFont("B", 10.5); c.setFillColor(INK); c.drawString(MX + 14, y, name)
        y = para(MX + 150, y, desc, W - 2 * MX - 150, size=10, color=GRAY) - 6
    y -= 14; y = subhead(y, t["btn_h"])
    size = 250; wx = MX + 4; shot("cold", wx, y, size); cx = wx + size / 2; cy = y - size / 2
    rb = size * (0.5 / 1.54 + 0.13 / 1.54) + 6
    for ang, name in {150: "UP", 210: "DOWN", 30: "START", 330: "BACK", 180: "LIGHT"}.items():
        a = math.radians(ang); bx = cx + math.cos(a) * rb; by = cy + math.sin(a) * rb; left = math.cos(a) < 0
        ex = bx + (-26 if left else 26); c.setStrokeColor(GRAY); c.setLineWidth(0.8); c.line(bx, by, ex, by)
        c.setFont("B", 9); c.setFillColor(GRAY if name == "LIGHT" else INK)
        if left: c.drawRightString(ex - 4, by - 3, name)
        else: c.drawString(ex + 4, by - 3, name)
    tx = wx + size + 78; ty = y - 12
    for name, desc in t["btn"]:
        c.setFont("B", 10.5); c.setFillColor(INK); c.drawString(tx, ty, name); ty = para(tx, ty - 14, desc, W - MX - tx, size=9.2, color=GRAY) - 8
    c.setFont("R", 8.4); c.setFillColor(GRAY); c.drawString(MX, 52, t["foot"])

    # ---------------- page 2: before ----------------
    y = page(t["p2h"]); y = cards(t["p2"], y, 3, 150)
    y -= 12; c.setFillColor(HexColor("#EAF3FA")); box_h = 70; c.roundRect(MX, y - box_h + 12, W - 2 * MX, box_h, 8, stroke=0, fill=1); para(MX + 14, y - 6, t["skip"], W - 2 * MX - 28, size=9.4)

    # ---------------- page 3: during ----------------
    y = page(t["p3h"]); size = 250; sx = MX; shot("cold", sx, y, size)
    # callouts: each line ends at the edge of the element it points to (fractions of the 260 px display)
    pts = [(0.44, 0.275, -1), (0.27, 0.45, -1), (0.62, 0.605, 1), (0.22, 0.69, -1), (0.29, 0.785, -1), (0.72, 0.785, 1), (0.946, 0.33, 1)]
    scr0 = size * 0.27 / 1.54; scr = size / 1.54
    for i, (fx, fy, side) in enumerate(pts):
        px = sx + scr0 + fx * scr; py = y - scr0 - fy * scr; bx = sx + (8 if side < 0 else size - 8)
        c.setStrokeColor(RED); c.setLineWidth(0.9); c.line(px, py, bx, py); c.setFillColor(RED); c.circle(px, py, 1.8, stroke=0, fill=1); badge(bx, py, i + 1, RED, 7)
    lx = sx + size + 26; ly = y - 6
    for i, (name, desc) in enumerate(t["anno"]):
        badge(lx + 7, ly + 3, i + 1, RED, 7); c.setFont("B", 10.2); c.setFillColor(INK); c.drawString(lx + 22, ly, name); ly = para(lx + 22, ly - 13, desc, W - MX - lx - 22, size=9, color=GRAY) - 5
    y = min(y - size, ly) - 4
    y = para(MX, y, t["chart"], W - 2 * MX, size=9.4, color=GRAY) - 10
    cards(t["p3b"], y, 3, 132, numbered=False)

    # ---------------- page 4: data screens, each with its explanations ----------------
    groups = []                                  # [(heading, [(name, desc), ...]), ...] from t["hr"]
    for name, desc in t["hr"]:
        if desc is None:
            groups.append((name, []))
        else:
            groups[-1][1].append((name, desc))
    def block(y, key, heading, rows, size=150):
        """Screen on the left, its heading and explanations on the right."""
        shot(key, MX, y, size)
        x = MX + size + 18; wcol = W - MX - x; ty = y - 10
        c.setFont("B", 12); c.setFillColor(ICE); c.drawString(x, ty, heading); c.setStrokeColor(LINE); c.line(x, ty - 5, W - MX, ty - 5); ty -= 20
        for name, desc in rows:
            c.setFont("B", 9.4); c.setFillColor(INK); c.drawString(x, ty, name)
            ty = para(x + 92, ty, desc, wcol - 92, size=8.8, color=GRAY, lead=12) - 3
        return min(y - size, ty) - 16
    y = page(t["pdh"]); y = para(MX, y, t["pdi"], W - 2 * MX) - 10
    keys = ["page_time", "page_sofar", "page_body"]
    for key, (heading, rows) in zip(keys, groups[:3]):
        y = block(y, key, heading, rows)
    sum_heading, sum_rows = groups[3]

    # ---------------- page 5: session ----------------
    y = page(t["p4h"]); y = cards(t["p4"], y, 4, 122); y -= 22; y = subhead(y, t["save_h"]); para(MX, y, t["save"], W - 2 * MX)

    # ---------------- page 6: finishing ----------------
    y = page(t["p5h"])
    y = block(y, "sum_save", sum_heading, [(t["sum_note"][0], t["sum_note"][1])] + sum_rows, size=165)
    cards([c_ for c_ in t["p5"] if c_[0] != "sum_save"], y, 4, 118)

    # ---------------- page 7: settings ----------------
    y = page(t["p6h"]); y = para(MX, y, t["set_i"], W - 2 * MX) - 10
    cx3 = [MX, MX + 170, MX + 250]; c.setFont("B", 9); c.setFillColor(GRAY)
    for x, h_ in zip(cx3, t["set_cols"]): c.drawString(x, y, h_)
    y -= 6; c.setStrokeColor(LINE); c.line(MX, y, W - MX, y); y -= 15
    for name, dflt, what in t["set"]:
        c.setFont("B", 9.8); c.setFillColor(INK); c.drawString(cx3[0], y, name); c.setFont("M", 9); c.drawString(cx3[1], y, dflt); para(cx3[2], y, what, W - MX - cx3[2], size=9.4, color=GRAY); y -= 19
    y -= 10; cards(t["p6b"], y, 3, 150, numbered=False)

    # ---------------- page 8: stats, Garmin Connect, notes ----------------
    y = page(t["p7h"]); key, head, body = t["stats"]; size = 190; shot(key, MX, y, size)
    tx = MX + size + 24; c.setFont("B", 11); c.setFillColor(INK); c.drawString(tx, y - 22, head); para(tx, y - 40, body, W - MX - tx, size=9.8, color=GRAY)
    y -= size + 16; y = subhead(y, t["gc_h"]); y = bullets(t["gc"], y) - 12; y = subhead(y, t["safe_h"]); y = bullets(t["safe"], y) - 14
    # support box: centred sentence, then two linked buttons (text buttons, no third-party logos)
    bh = 92; box_top = y - 6
    c.setFillColor(HexColor("#FBEFE3")); c.roundRect(MX, box_top - bh, W - 2 * MX, bh, 8, stroke=0, fill=1)
    c.setFont("R", 9.6); c.setFillColor(INK); ty = box_top - 22
    for ln in simpleSplit(t["coffee"], "R", 9.6, W - 2 * MX - 40):
        c.drawCentredString(W / 2, ty, ln); ty -= 14
    buttons = (("PayPal", "https://www.paypal.com/paypalme/hbrtkp", HexColor("#2B6CB0"), HexColor("#FFFFFF")),
               ("buycoffee.to", "https://buycoffee.to/hbrtkp", HexColor("#FFAA00"), INK))
    bh2 = 26; gap = 14
    widths = [c.stringWidth(lbl, "B", 11) + 36 for lbl, *_ in buttons]
    x = (W - (sum(widths) + gap * (len(buttons) - 1))) / 2; by2 = box_top - bh + 16
    for (lbl, url, fill, ink), bw2 in zip(buttons, widths):
        c.setFillColor(fill); c.roundRect(x, by2, bw2, bh2, bh2 / 2, stroke=0, fill=1)
        c.setFillColor(ink); c.setFont("B", 11); c.drawCentredString(x + bw2 / 2, by2 + 8.5, lbl)
        c.linkURL(url, (x, by2, x + bw2, by2 + bh2), relative=0)
        x += bw2 + gap
    c.save(); return out + t["file"]

if __name__ == "__main__":
    for lang in ("pl", "en"): print(build(lang))
