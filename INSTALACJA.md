# Brrn · budowanie i instalacja

Jak z plików projektu zrobić aplikację i wgrać ją na zegarek Garmin Forerunner · 1.6.2

**Zanim zaczniesz**

- Kod aplikacji został dokładnie przetestowany w emulatorze, ale nie był jeszcze kompilowany kompilatorem Garmina. Pierwsze budowanie może zgłosić błędy. To normalne przy pierwszej kompilacji: skopiuj treść błędu z okna VS Code i prześlij ją autorowi poprawek.
- Całość jest darmowa. Potrzebujesz komputera (Windows, macOS lub Linux), kabla USB od zegarka i konta Garmin (tego samego, co w Garmin Connect). Pierwsze przejście zajmuje około 30–45 minut.

## Część A · Przygotowanie komputera (robisz raz)

### 1. Zainstaluj Javę

- Wejdź na adoptium.net i pobierz „Temurin 17 (LTS)” dla swojego systemu.
- Uruchom instalator i klikaj „Dalej”. W Windows zaznacz opcję „Set JAVA_HOME variable”, jeśli instalator ją pokaże.
- Po co: narzędzia Garmina są napisane w Javie i bez niej się nie uruchomią.

### 2. Zainstaluj Visual Studio Code

- Wejdź na code.visualstudio.com, pobierz i zainstaluj program. To darmowy edytor, w którym działa wtyczka Garmina.

### 3. Zainstaluj Connect IQ SDK Manager

- Wejdź na developer.garmin.com/connect-iq/sdk i pobierz „SDK Manager” dla swojego systemu. Rozpakuj i uruchom.
- Zaloguj się kontem Garmin i zaakceptuj licencję.
- W zakładce „SDK” kliknij pobieranie przy najnowszej wersji (pierwsza na liście) i poczekaj. Potem ustaw ją jako bieżącą („Set as current SDK”), jeśli program o to zapyta.
- W zakładce „Devices” pobierz urządzenia z listy niżej. Do eksportu pliku .iq potrzebne są wszystkie; do zbudowania pliku na własny zegarek wystarczy Twój model.

**Modele wpisane w projekcie (103 urządzenia)**

- fēnix 9 Pro Solar 47/51 mm, 9 Pro 43/47/51 mm, 9 43/47 mm, 8 Pro, 8, 8 Solar, E, 7X/7/7S i wersje Pro, 6X Pro, 6/6 Pro, 6S/6S Pro, 5X Plus, 5 Plus, 5S Plus (przez wspólny sprzęt także tactix 7/8, quatix 6/7/8, Enduro 2).
- MARQ Gen 3, MARQ Gen 2 i Aviator Gen 2, MARQ Gen 1 (8 wersji); epix 2 i epix 2 Pro 42/47/51 mm (także quatix 7 Sapphire/Pro, tactix 7 AMOLED, D2 Mach 1 Pro); Enduro, Enduro 3, Enduro 4; Descent Mk3 43/51 mm, G2, Mk2, Mk2S; D2 Mach 2 Pro, Mach 2, Mach 1; Approach S72 43/47 mm, S70 42/47 mm.
- Forerunner 970, 965, 955, 945, 945 LTE, 745, 570 42/47 mm, 265, 265s, 255 (4 warianty), 245 (i Music), 170 (i Music), 165 (i Music), 70.
- Instinct 3 AMOLED 50/45 mm, Instinct Crossover AMOLED.
- Zegarki dotykowe: vívoactive 6, 5, 4, 4S; Venu 4 45/41 mm, 3, 3S, 2 Plus, 2, 2S, Venu, Venu Mercedes-Benz; D2 Air, D2 Air X10 (i X15); Legacy Darth Vader, First Avenger, Captain Marvel, Rey; Approach S50. START i BACK są na przyciskach, a zamiast UP i DOWN działa przesunięcie palca w dół i w górę. Na pozostałych zegarkach dotyk jest wyłączony.
- Kompilator potrzebuje każdego z nich pobranego w SDK Managerze (zakładka Devices). Jeśli zgłosi nieznane urządzenie, pobierz je albo usuń jego linię z manifest.xml – modele są tam pogrupowane i opisane.

### 4. Dodaj wtyczkę Monkey C do VS Code

- W VS Code otwórz widok rozszerzeń: menu View → Extensions (albo Ctrl+Shift+X).
- Wpisz „Monkey C”, wybierz rozszerzenie wydawcy Garmin i kliknij Install. Zamknij i otwórz VS Code ponownie.
- Naciśnij Ctrl+Shift+P (macOS: Cmd+Shift+P), wpisz „Verify Installation” i wybierz „Monkey C: Verify Installation”. Powinien pojawić się komunikat, że instalacja jest poprawna.

### 5. Wygeneruj klucz dewelopera

- Ctrl+Shift+P → „Monkey C: Generate a Developer Key”. Wskaż folder, w którym klucz ma zostać zapisany, np. Dokumenty/Garmin.
- Zachowaj ten plik. Tym samym kluczem podpisujesz każdą kolejną wersję aplikacji; bez niego zegarek potraktuje nową wersję jak inną aplikację.

## Część B · Budowanie aplikacji

### 6. Otwórz projekt

- Rozpakuj Brrn.zip w wybranym miejscu, np. Dokumenty/Garmin/Brrn.
- W VS Code: File → Open Folder… i wskaż folder Brrn, czyli ten, w którym leży plik manifest.xml. Jeśli VS Code zapyta, czy ufasz autorom folderu, potwierdź.

### 7. Sprawdź aplikację w symulatorze

- W panelu po lewej otwórz plik source/BrrnApp.mc (kliknij go).
- Menu Run → Run Without Debugging (Ctrl+F5). Z listy urządzeń wybierz fr955.
- Otworzy się okno symulatora z zegarkiem. Przyciski zegarka klikasz myszą; START to prawy górny, BACK prawy dolny, UP i DOWN są po lewej.
- Przejdź jedną sesję: START → Morsowanie → START (temperatura) → START (akwen) → START (wchodzę) → odczekaj chwilę → START (wychodzę) → START (samopoczucie) → START (zapisz).
- Tętno w symulatorze ustawisz w menu Simulation → Activity Data lub Settings, zależnie od wersji.

**Jeśli pojawią się błędy kompilacji**

- Na dole VS Code otworzy się panel z czerwonymi liniami i numerami wierszy. Zaznacz całą treść, skopiuj i prześlij. Zwykle to kilka drobnych poprawek.
- Gdyby problem dotyczył czcionek (pliki .fnt), w pliku source/Util.mc zmień USE_CUSTOM_FONTS = true na false. Aplikacja użyje wtedy czcionek zegarka i będzie działać, tylko z innym krojem.

### 8. Zbuduj plik na zegarek

- Ctrl+Shift+P → „Monkey C: Build for Device”.
- Wybierz swój model (fr955).
- Na pytanie „Select build mode” wybierz Release. To wersja na zegarek: mniejsza i szybsza. Debug służy tylko do szukania błędów w symulatorze.
- Wskaż folder wyjściowy, np. nowy folder „build” wewnątrz projektu.
- Po chwili w tym folderze pojawi się plik Brrn.prg. To jest gotowa aplikacja.

## Część C · Wgranie na zegarek

### 9. Skopiuj plik na zegarek

- Podłącz zegarek kablem USB do komputera.
- Windows: w Eksploratorze pojawi się urządzenie z nazwą zegarka. Otwórz je, wejdź do pamięci wewnętrznej, potem do folderu GARMIN i folderu APPS.
- macOS: Forerunner 955 łączy się w trybie MTP, którego Finder nie obsługuje. Zainstaluj darmowy program OpenMTP (openmtp.ganeshrvel.com) i w nim otwórz GARMIN/APPS.
- Skopiuj Brrn.prg do folderu APPS.
- Bezpiecznie odłącz zegarek. Poczekaj, aż się uruchomi; pierwsze uruchomienie po wgraniu trwa kilka sekund dłużej.

### 10. Uruchom aplikację

- Na tarczy naciśnij START. Otworzy się lista aktywności i aplikacji; Brrn będzie na niej (zwykle na końcu).
- Jeśli jej nie widać: przytrzymaj UP → Aktywności i aplikacje → Dodaj, i wybierz Brrn.
- Przy pierwszym uruchomieniu zegarek może zapytać o zgody (pozycja, czujniki, profil). Zaakceptuj je.

**Co sprawdzić przy pierwszej prawdziwej sesji**

- Czy po zapisie w Garmin Connect pojawia się aktywność „Morsowanie” lub „Sauna” z polami (temperatura, tętno min, Body Battery).
- Czy na ekranie CIAŁO (UP z ekranu głównego) są wartości oddechu i stresu, czy „--”.
- Czy ekran zapala się przy osiągnięciu celu.
- Czy sauna nie zawyża obciążenia treningowego w Garmin Connect.

## Część D · Plik .iq do sklepu Connect IQ

### 11. Przygotuj urządzenia

- Plik .iq zawiera aplikację dla wszystkich zegarków z manifest.xml naraz, więc w SDK Managerze (zakładka Devices) muszą być pobrane wszystkie. Najprościej pobrać całe grupy API od 3.2 w górę.
- Zaktualizuj SDK do najnowszej wersji (zakładka SDK) – nowe zegarki pojawiają się tylko w nowych SDK.

### 12. Podnieś numer wersji

- Przed każdą aktualizacją w sklepie podnieś wersję w pliku VERSION: nowe funkcje 1.0.0 → 1.1.0, poprawki 1.1.0 → 1.1.1. Dopisz wpis w ZMIANY.md i CHANGELOG.md.
- Ten sam numer wpiszesz w formularzu sklepu; sklep nie przyjmie wersji niższej lub równej już opublikowanej.

### 13. Wyeksportuj plik

- W VS Code otwórz folder Brrn, naciśnij Ctrl+Shift+P i wybierz „Monkey C: Export Project”.
- Wskaż folder docelowy, np. D:\Garmin\Connect IQ. Eksport buduje aplikację po kolei dla każdego wariantu zegarka („1 OUT OF … DEVICES BUILT”) i kończy się napisem BUILD SUCCESSFUL. Powstaje plik Brrn.iq.
- Ostrzeżenia (WARNING) nie blokują eksportu: „launcher icon … will be scaled” oznacza tylko inny rozmiar ikony, a „is being ignored … minimum API Level” – że dany zegarek jest za stary i zostanie pominięty. Błąd (ERROR) przerywa eksport – wtedy skopiuj log i prześlij.

**Klucz dewelopera**

- Każdą wersję podpisuj tym samym plikiem developer_key co pierwszą. Plik .iq podpisany innym kluczem sklep odrzuci jako inną aplikację. Zrób kopię klucza w bezpiecznym miejscu.

**Przed wgraniem do sklepu: sprawdź, co zbudowałeś**

- Jeden folder projektu. Nową paczkę Brrn.zip rozpakuj zawsze do tego samego folderu (C:\Users\…\Garmin\Brrn), zastępując pliki. Nie trzymaj obok starszych kopii – VS Code buduje ten folder, który ma otwarty.
- Numer na ekranie startowym. Po eksporcie uruchom aplikację w symulatorze (F5) z tego samego folderu i odczytaj numer pod nazwą Brrn. Ma być równy numerowi z pliku VERSION i temu, który wpiszesz w sklepie.
- Numer w nazwie pliku. Zmień nazwę wyeksportowanego pliku na Brrn-1.6.2.iq (z bieżącym numerem). Stary plik nie udaje wtedy nowego.
- Po aktualizacji z telefonu sprawdź numer na ekranie startowym zegarka.

### 14. Wgraj nową wersję do sklepu

- Zaloguj się na apps.garmin.com/developer/dashboard, otwórz aplikację Brrn i wybierz wgranie nowej wersji (Upload new version).
- Wskaż plik Brrn.iq, wpisz numer wersji z pliku VERSION, a w polu „Co nowego” wklej tekst z promo/Garmin IQ/co_nowego_PL.txt (wersja angielska: whats_new_EN.txt).
- Opis, zrzuty ekranu i baner są gotowe w folderze promo/Garmin IQ. Po wysłaniu wersja czeka na zatwierdzenie przez Garmina – zwykle od kilku godzin do kilku dni; aktualizacja trafi do zegarków automatycznie przez aplikację Connect IQ w telefonie.

## Część E · Na później

### Aktualizacja aplikacji

- Po każdej zmianie w kodzie powtórz kroki 8 i 9 i nadpisz plik Brrn.prg na zegarku. Statystyki i ustawienia zwykle zostają, bo aplikacja ma ten sam identyfikator.

### Usunięcie aplikacji

- Usuń plik Brrn.prg z folderu GARMIN/APPS albo odinstaluj aplikację w telefonie w Garmin Connect / Connect IQ.

### Gdy aplikacja się wysypie (ikona „IQ!”)

- Podłącz zegarek i otwórz plik GARMIN/APPS/LOGS/CIQ_LOG.YML. Jest w nim nazwa błędu i numer wiersza. Prześlij jego treść.

### Ustawienia z telefonu i sklep Connect IQ

- Aplikacja wgrana kablem nie pokazuje ustawień w telefonie; wszystkie ustawienia są w menu na zegarku.
- Ustawienia w telefonie pojawią się po opublikowaniu aplikacji w sklepie Connect IQ (apps.garmin.com/developer). Można ją opublikować jako wersję beta, widoczną tylko dla Ciebie. Jak przygotować plik do sklepu – część D.
