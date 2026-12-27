"""Builds the publishing materials in Brrn/promo/ (Garmin IQ, Facebook, Reddit).
Everything that can change comes from the project: version (VERSION), what's new
(latest section of ZMIANY.md / CHANGELOG.md), number of devices (manifest.xml),
screens (rendered from the app code). The feature list below must be kept in
line with the app - pack.sh runs this on every release."""
import json, os, re, shutil
from PIL import Image, ImageDraw, ImageFont
import render_real as R
COFFEE = {"pl": "Jeśli aplikacja Ci się podoba i chcesz podziękować, możesz postawić mi kawę: PayPal https://www.paypal.com/paypalme/hbrtkp · buycoffee.to https://buycoffee.to/hbrtkp", "en": "If you like this app and want to say thanks, you can buy me a coffee: PayPal https://www.paypal.com/paypalme/hbrtkp · buycoffee.to https://buycoffee.to/hbrtkp", "pl_md": "Jeśli aplikacja Ci się podoba i chcesz podziękować, możesz postawić mi kawę: [PayPal](https://www.paypal.com/paypalme/hbrtkp) · [buycoffee.to](https://buycoffee.to/hbrtkp)", "en_md": "If you like this app and want to say thanks, you can buy me a coffee: [PayPal](https://www.paypal.com/paypalme/hbrtkp) · [buycoffee.to](https://buycoffee.to/hbrtkp)"}
STORE = {"pl": "https://apps.garmin.com/pl-PL/apps/509bdea7-eaee-40ac-9df0-c5d15f6ef865", "en": "https://apps.garmin.com/apps/509bdea7-eaee-40ac-9df0-c5d15f6ef865"}
B = "/home/claude/Brrn/"; E = "/home/claude/emu/"; P = B + "promo/"; FD = R.FD
VER = open(B + "VERSION").read().strip()
DEV = len(re.findall(r"<iq:product id=", open(B + "manifest.xml").read()))
PL_WATCH = "zegarki" if DEV % 10 in (2, 3, 4) and DEV % 100 not in (12, 13, 14) else "zegarków"
def latest(path):
    z = open(path, encoding="utf-8").read(); parts = re.split(r"\n## ", z); head, body = parts[1].split("\n", 1)
    return head.strip(), body.strip()
WN_PL = latest(B + "ZMIANY.md"); WN_EN = latest(B + "CHANGELOG.md")
F = {
 "pl": {"tag": "Morsowanie, sauna i sesje na zegarku Garmin",
        "short": "Stoper, cele i alarmy dla morsowania i sauny, praca serca na żywo, zapis do Garmin Connect.",
        "features": ["Trzy tryby: Morsowanie, Sauna i Sesja (sauna i woda na zmianę, z limitem rund lub bez)",
                     "Cele czasu ustawiane co minutę, pierścień postępu i zielony drugi obieg po celu",
                     "Tętno na żywo i wykres tętna z całej sesji w pięciu kolorach stref",
                     "Cztery ekrany danych: główny, CZAS, SESJA, CIAŁO (zmienność tętna, oddech, stres, Body Battery)",
                     "Temperatura wody i sauny (także osobno dla każdej sauny), rodzaj akwenu, typ sauny, samopoczucie",
                     "Tętno minutę po wyjściu i czas uspokojenia po wejściu do zimnej wody",
                     "Alarmy czasu i tętna, wibracja co ustawiony czas, prowadzenie oddechu",
                     "Zapis do Garmin Connect jako „Morsowanie” i „Sauna” (na życzenie z temperaturą w nazwie), z polami, wykresami i pogodą",
                     "Statystyki sezonu: wejścia, czasy, rekordy wody i sauny",
                     "Obsługa przyciskami (mokre palce); na zegarkach dotykowych przewijanie przesunięciem palca. Polski i angielski",
                     "Ustawienie „Duży tekst”: wszystkie napisy większe o około jedną piątą",
                     "Oddech szacowany z tętna, gdy zegarek go nie podaje (bez paska na klatkę piersiową)"],
        "devices": f"{DEV} {PL_WATCH}: z pięcioma przyciskami (fēnix, MARQ, epix, tactix, quatix, Enduro, Descent, D2, Approach, Forerunner, Instinct AMOLED) oraz dotykowe vívoactive, Venu, D2 Air, Legacy i Approach S50."},
 "en": {"tag": "Cold plunge, sauna and sessions on your Garmin watch",
        "short": "Timer, goals and alarms for cold plunges and the sauna, live heart data, saved to Garmin Connect.",
        "features": ["Three modes: Cold plunge, Sauna and Session (sauna and water in turns, with or without a round limit)",
                     "Time goals in 1-minute steps, a progress ring and a green second lap past the goal",
                     "Live heart rate and a whole-session heart-rate line in five zone colours",
                     "Four data screens: main, TIME, SESSION, BODY (HRV, breathing, stress, Body Battery)",
                     "Water and sauna temperature (also per sauna), water type, sauna type, how you feel",
                     "Heart rate one minute after leaving and settle time after entering cold water",
                     "Time and heart-rate alarms, interval vibration, breathing guide",
                     "Saved to Garmin Connect as “Cold plunge” and “Sauna” (with the temperature in the name if you like), with fields, charts and weather",
                     "Season stats: entries, times, plunge and sauna records",
                     "Button control (wet fingers); on touch watches swipe to scroll. English and Polish",
                     "“Large text” setting: all text about one fifth larger",
                     "Breathing rate estimated from the heart beat when the watch gives none (no chest strap)"],
        "devices": f"{DEV} watches: five-button (fēnix, MARQ, epix, tactix, quatix, Enduro, Descent, D2, Approach, Forerunner, Instinct AMOLED) and the touch watches vívoactive, Venu, D2 Air, Legacy and Approach S50."},
}
shots = json.load(open(E + "shots.json"))
def scr(lang, key, frame=True, size=None, bg=(12, 14, 18)):
    sh = next(s for s in shots["260" if lang == "pl" else "eng"] if s["key"] == key)
    im = R.draw_menu(sh, R.FONTS[260]) if sh.get("menu") else R.draw_ops(sh)
    if frame: im = R.watch(im, 260, bg)
    return im.resize((size, size), Image.LANCZOS) if size else im
def font(n, bold=True): return ImageFont.truetype(FD + ("Outfit-Bold.ttf" if bold else "Outfit-Regular.ttf"), n)
BG = (12, 14, 18); ICE = (85, 170, 255); HEAT = (255, 170, 0); WHITE = (240, 242, 246); GRAY = (150, 156, 166)
ICON = Image.open(B + "ikona_512.png").convert("RGBA")
# official Connect IQ badge (Garmin brand assets, used unaltered; dark variant for dark backgrounds)
BADGE = Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets", "ciq_badge_dark.png")).convert("RGBA")
def poster(w, h, lang, keys, title_size, path, bullets=0, social=True):
    t = F[lang]; im = Image.new("RGB", (w, h), BG); d = ImageDraw.Draw(im)
    d.rectangle([0, h - max(6, h // 120), w // 2, h], fill=ICE); d.rectangle([w // 2, h - max(6, h // 120), w, h], fill=HEAT)   # ice / heat stripe
    m = int(w * 0.05); ic = int(title_size * 1.25); im.paste(ICON.resize((ic, ic), Image.LANCZOS), (m, m), ICON.resize((ic, ic), Image.LANCZOS))
    d.text((m + ic + int(m * 0.4), m + ic // 2), "Brrn", font=font(title_size), fill=WHITE, anchor="lm")
    d.text((m, m + ic + int(title_size * 0.45)), t["tag"], font=font(int(title_size * 0.42), False), fill=GRAY, anchor="lt")
    top = m + ic + int(title_size * 1.25); n = len(keys)
    if bullets:
        cols_w = int(w * 0.52); ws = min(int((h - top - m) * 0.95), int((w - cols_w - 2 * m))); 
        y0 = top + (h - top - m - ws) // 2; im.paste(scr(lang, keys[0], size=ws, bg=BG), (w - m - ws, y0))
        y = top + int(title_size * 0.3); fs = int(title_size * 0.34)
        for f in t["features"][:bullets]:
            d.ellipse([m, y + fs * 0.35, m + fs * 0.45, y + fs * 0.8], fill=ICE if keys else HEAT)
            lines = []; line = ""
            for word in f.split():
                if d.textlength(line + " " + word, font=font(fs, False)) > cols_w - m: lines.append(line); line = word
                else: line = (line + " " + word).strip()
            lines.append(line)
            for ln in lines: d.text((m + fs, y), ln, font=font(fs, False), fill=WHITE); y += int(fs * 1.3)
            y += int(fs * 0.45)
    else:
        ws = min(int((w - 2 * m) / n * 0.98), h - top - int(m * 1.6) - (max(48, int(title_size * 0.85)) - int(m * 0.6) if social else 0))
        gap = (w - 2 * m - ws * n) / max(n - 1, 1)
        for i, k in enumerate(keys): im.paste(scr(lang, k, size=ws, bg=BG), (int(m + i * (ws + gap)), top + int(m * 0.2)))
    bh_ = max(48, int(title_size * 0.85)); bw_ = int(bh_ * BADGE.width / BADGE.height); bd = BADGE.resize((bw_, bh_), Image.LANCZOS)
    if social: im.paste(bd, (m, h - int(m * 0.55) - bh_), bd)
    d.text((w - m, h - int(m * 0.55)), f"v{VER} · {t['devices'].split(':')[0]}", font=font(max(14, int(title_size * 0.26)), False), fill=GRAY, anchor="rb")
    im.save(path, optimize=True)
def write(path, text): open(path, "w", encoding="utf-8").write(text.strip() + "\n")
def bullets(lang): return "\n".join("• " + f for f in F[lang]["features"])
DEV_ONLY = re.compile(r"README|INSTALACJA|INSTALL|promo/|VERSION|instrukcj|manual|Materiały|materiał|Publishing|publishing|Wersjonowanie|Versioning|changelog|historii zmian|Note on supporting|wsparcia autora|Porządki w kodzie|Code clean-up|^- Testy:|^- Tests:", re.I)
def user_lines(body):
    out = [l for l in body.split("\n") if not (l.startswith("- ") and DEV_ONLY.search(l))]
    # drop section headings that are left empty
    res = []
    for i, l in enumerate(out):
        if l and not l.startswith("- ") and (i + 1 >= len(out) or not out[i + 1].startswith("- ")): continue
        res.append(l)
    return "\n".join(res).strip()
WN_PL = (WN_PL[0], user_lines(WN_PL[1])); WN_EN = (WN_EN[0], user_lines(WN_EN[1]))
def wn(lang):
    head, body = WN_PL if lang == "pl" else WN_EN
    if VER == "1.0.0": return f"{head}\n" + ("Pierwsze wydanie." if lang == "pl" else "First release.")
    body = re.sub(r"^(Nowości|Zmiany|Poprawki|Added|Changed|Fixed)$", lambda m: m.group(1) + ":", body, flags=re.M)
    return f"{head}\n{body}"

if os.path.isdir(P): shutil.rmtree(P)
G = P + "Garmin IQ/"; FB = P + "Facebook/"; RD = P + "Reddit/"
for d in (G, FB, RD): os.makedirs(d)
# ---------------- Garmin IQ store ----------------
for lang, suf in (("pl", "PL"), ("en", "EN")):
    t = F[lang]
    write(G + f"opis_{suf}.txt" if lang == "pl" else G + f"description_{suf}.txt",
          f"{t['short']}\n\n" + bullets(lang) + "\n\n" + (f"Zgodność: {t['devices']}\nWersja: {VER}\n\nUwaga: pola i wykresy aplikacji pokazują się w Garmin Connect przy instalacji ze sklepu. Aplikacja jest stoperem i dziennikiem – nie zastępuje rozsądku ani drugiej osoby przy wodzie.\n\nUprawnienie „komunikacja”: po sesji aplikacja przekazuje jej podsumowanie aplikacji towarzyszącej na Twoim telefonie, jeśli ją masz. Nic nie jest wysyłane do autora ani do internetu.\n\n" + COFFEE["pl"] if lang == "pl"
          else f"Compatibility: {t['devices']}\nVersion: {VER}\n\nNote: the app's fields and charts appear in Garmin Connect when it is installed from the store. The app is a timer and a log – it does not replace good judgement or a second person by the water.\n\nThe “communications” permission: after a session the app hands its summary to a companion app on your own phone, if you have it. Nothing is sent to the author or to the internet.\n\n" + COFFEE["en"]))
    write(G + (f"co_nowego_{suf}.txt" if lang == "pl" else f"whats_new_{suf}.txt"), wn(lang))
    keys = ["cold", "sauna", "round", "page_body", "sum_save", "stats"]
    for i, k in enumerate(keys, 1):
        scr(lang, k, frame=False, size=454).save(G + f"ekran_{i}_{suf}.png" if lang == "pl" else G + f"screen_{i}_{suf}.png")
    poster(1440, 720, lang, ["cold", "sauna", "round"], 92, G + f"baner_1440x720_{suf}.png" if lang == "pl" else G + f"banner_1440x720_{suf}.png", social=False)
ICON.save(G + "ikona_512.png")
# ---------------- Facebook ----------------
for lang, suf in (("pl", "PL"), ("en", "EN")):
    t = F[lang]
    poster(1200, 630, lang, ["cold", "round", "sum_save"], 72, FB + f"link_1200x630_{suf}.png")
    poster(1080, 1080, lang, ["round"], 84, FB + f"kwadrat_1080x1080_{suf}.png" if lang == "pl" else FB + f"square_1080x1080_{suf}.png", bullets=6)
    if lang == "pl":
        write(FB + "post_PL.txt", f"""🧊🔥 Brrn {VER} – morsowanie i sauna na zegarku Garmin

Zrobiłem aplikację, której sam brakowało mi nad wodą i w saunie: {t['short'][0].lower() + t['short'][1:]}

{bullets(lang)}

Zgodne zegarki: {t['devices']}

{'Pierwsze wydanie.' if VER == '1.0.0' else 'Co nowego w ' + VER + ':' + chr(10) + WN_PL[1]}

Link do Connect IQ Store: {STORE['pl']}

☕ {COFFEE["pl"]}
#morsowanie #sauna #garmin #coldplunge #connectiq""")
    else:
        write(FB + "post_EN.txt", f"""🧊🔥 Brrn {VER} – cold plunge and sauna on your Garmin watch

I built the app I was missing by the water and in the sauna: {t['short'][0].lower() + t['short'][1:]}

{bullets(lang)}

Compatible watches: {t['devices']}

{'First release.' if VER == '1.0.0' else 'What' + chr(39) + 's new in ' + VER + ':' + chr(10) + WN_EN[1]}

Connect IQ Store link: {STORE['en']}

☕ {COFFEE["en"]}
#coldplunge #sauna #garmin #connectiq #coldexposure""")
# ---------------- Reddit ----------------
for lang, suf in (("pl", "PL"), ("en", "EN")):
    t = F[lang]
    poster(1920, 1080, lang, ["cold", "sauna", "round", "page_body"], 110, RD + f"obraz_1920x1080_{suf}.png" if lang == "pl" else RD + f"image_1920x1080_{suf}.png")
    poster(1200, 1200, lang, ["sauna"], 90, RD + f"kwadrat_1200x1200_{suf}.png" if lang == "pl" else RD + f"square_1200x1200_{suf}.png", bullets=7)
write(RD + "post_EN.md", f"""**Suggested subreddits:** r/Garmin, r/coldplunge, r/Sauna, r/garminfenix, r/Forerunner (check each subreddit's self-promotion rules first)

**Title:** I made Brrn, a free Connect IQ app for cold plunges, sauna and contrast sessions (v{VER})

Hi! I do cold plunges and sauna, and none of the Garmin apps fit, so I built my own. {F['en']['short']}

{bullets('en')}

**Compatibility:** {F['en']['devices']}

{'**First release.**' if VER == '1.0.0' else '**What' + chr(39) + 's new in ' + VER + ':**' + chr(10) + WN_EN[1]}

Store link: {STORE['en']} Feedback very welcome – especially from fēnix / epix / Enduro owners, I tested mostly on a Forerunner 955.

☕ {COFFEE["en_md"]}""")
write(RD + "post_PL.md", f"""**Sugerowane subreddity:** r/Polska (wątek tematyczny), r/morsowanie (jeśli istnieje), r/Garmin – sprawdź zasady autopromocji

**Tytuł:** Zrobiłem Brrn – aplikację Connect IQ do morsowania, sauny i sesji (v{VER})

Morsuję i chodzę do sauny, a żadna aplikacja na zegarek Garmina mi nie pasowała, więc napisałem własną. {F['pl']['short']}

{bullets('pl')}

**Zgodność:** {F['pl']['devices']}

{'**Pierwsze wydanie.**' if VER == '1.0.0' else '**Co nowego w ' + VER + ':**' + chr(10) + WN_PL[1]}

Link do sklepu: {STORE['pl']} Chętnie przyjmę uwagi – zwłaszcza od właścicieli fēnixów, epixów i Enduro, bo testowałem głównie na Forerunnerze 955.

☕ {COFFEE["pl_md"]}""")
write(P + "README.md", f"""# Materiały do publikacji – Brrn {VER}

Pliki w tym folderze powstają automatycznie przy pakowaniu każdej wersji (testy/promo.py), więc zawsze opisują bieżącą wersję: numer wersji, „co nowego” z ZMIANY.md / CHANGELOG.md, liczbę obsługiwanych zegarków z manifest.xml i ekrany rysowane z kodu aplikacji.

## Garmin IQ
- `opis_PL.txt`, `description_EN.txt` – opis do sklepu Connect IQ
- `co_nowego_PL.txt`, `whats_new_EN.txt` – pole „Co nowego” przy wysyłce nowej wersji
- `ekran_1-6_PL.png`, `screen_1-6_EN.png` – zrzuty ekranu 454×454 bez obudowy (morsowanie, sauna, sesja, CIAŁO, podsumowanie, statystyki)
- `ikona_512.png` – ikona aplikacji
- `baner_1440x720_PL.png`, `banner_1440x720_EN.png` – baner (rozmiar przyjęty z założenia; jeśli formularz sklepu poda inny, wystarczy przeskalować)

## GitHub
- Paczka `Brrn-github.zip` (powstaje obok `Brrn.zip`, skrypt testy/github.py) zawiera tylko pliki przeznaczone do publicznego repozytorium, podzielone na foldery po najwyżej 100 plików, bo tyle przyjmuje strona GitHuba przy jednym wgraniu.
- Do repozytorium nie trafiają foldery `promo/` i `testy/`, klucz dewelopera ani pliki `.prg` i `.iq`.
- Strona repozytorium to `README.md` (angielski) i `README.pl.md` (polski), oba z linkiem do aplikacji w Connect IQ Store.

## Facebook
- `post_PL.txt`, `post_EN.txt` – treść posta z linkiem do aplikacji w sklepie
- `link_1200x630_*.png` – grafika do posta z linkiem
- `kwadrat_1080x1080_PL.png`, `square_1080x1080_EN.png` – grafika kwadratowa

## Reddit
- `post_PL.md`, `post_EN.md` – tytuł, treść i sugerowane subreddity
- `obraz_1920x1080_PL.png`, `image_1920x1080_EN.png`, `kwadrat_1200x1200_PL.png`, `square_1200x1200_EN.png`

Każdy tekst kończy się prośbą o wsparcie (PayPal, buycoffee.to).

Przed publikacją sprawdź zasady autopromocji w danym subreddicie i grupie oraz wytyczne sklepu Connect IQ dotyczące linków w opisie.
""")
print("promo ok", VER, DEV)

# ---------------- brochures (PDF, A4, two pages) ----------------
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas as rl_canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import simpleSplit, ImageReader
from reportlab.lib.colors import HexColor
for nm, fn in (("BR", "Outfit-Regular.ttf"), ("BB", "Outfit-Bold.ttf"), ("BM", "DMMono-Regular.ttf")):
    pdfmetrics.registerFont(TTFont(nm, FD + fn))
FAMILIES = [("fēnix", "9 Pro Solar, 9 Pro, 9, 8 Pro, 8, 8 Solar, E, 7X Pro, 7X, 7 Pro, 7, 7S Pro, 7S, 6X Pro, 6 Pro, 6, 6S Pro, 6S, 5X Plus, 5 Plus, 5S Plus"), ("MARQ", "Gen 3 (Athlete, Adventurer, Aviator, Commander, Golfer, Diver), Gen 2, Aviator Gen 2, Gen 1 (Adventurer, Athlete, Aviator, Captain, Commander, Driver, Expedition, Golfer)"), ("epix", "Pro (Gen 2) 51/47/42 mm, (Gen 2)"),
            ("tactix", "8, 7 AMOLED, 7"), ("quatix", "8 Pro, 8, 7 Pro, 7 Sapphire, 7, 6"), ("Enduro", "4, 3, 2, Enduro"), ("Descent", "Mk3 51/43 mm, G2, Mk2, Mk2S"),
            ("D2", "Mach 2 Pro, Mach 2, Mach 1 Pro, Mach 1"), ("Approach", "S72 47/43 mm, S70 47/42 mm"), ("Forerunner", "970, 965, 955, 945 LTE, 945, 745, 570 47/42 mm, 265, 265S, 255, 255S, 245, 170, 165, 70 (255, 255S, 245, 170, 165 także w wersji Music)"), ("Instinct", "3 AMOLED 50/45 mm, Crossover AMOLED"), ("Dotykowe", "Venu 4 45/41 mm, 3, 3S, 2 Plus, 2, 2S, Venu · vívoactive 6, 5, 4, 4S · D2 Air X15, X10, D2 Air · Legacy · Approach S50")]
BX = {
 "pl": {"file": "Broszura_Brrn_PL.pdf", "screens_h": "Co widzisz na zegarku", "how_h": "Jak to działa", "gc_h": "W Garmin Connect", "dev_h": "Zgodne zegarki", "new_h": "Co nowego w wersji",
        "how": ["Wybierasz tryb, wpisujesz temperaturę (albo pomijasz BACK) i naciskasz START przy wejściu.", "W trakcie UP/DOWN przełącza cztery ekrany danych; START kończy fazę, BACK ×2 całą sesję.", "Po wyjściu aplikacja mierzy tętno po minucie, pyta o samopoczucie i zapisuje aktywność."],
        "gc": ["Aktywności „Morsowanie” i „Sauna” z mapą, tętnem i kaloriami.", "Pola aplikacji: temperatury, akwen, tętno min, uspokojenie, samopoczucie, zmienność, Body Battery przed/po.", "Wykresy zmienności, oddechu i stresu; pogoda przy morsowaniu."],
        "caps": [("cold", "Morsowanie"), ("sauna", "Sauna"), ("round", "Sesja"), ("page_time", "CZAS"), ("page_sofar", "SESJA"), ("page_body", "CIAŁO"), ("sum_save", "Podsumowanie"), ("stats", "Statystyki")],
        "safe": "Aplikacja jest stoperem i dziennikiem – nie zastępuje rozsądku ani drugiej osoby przy wodzie.", "store": "Connect IQ Store: wyszukaj „Brrn”", "get": "Pobierz z Connect IQ Store", "thanks_h": "Podziękuj kawą", "thanks": "Jeśli aplikacja Ci się podoba i chcesz podziękować, możesz postawić mi kawę:"},
 "en": {"file": "Brochure_Brrn_EN.pdf", "screens_h": "What you see on the watch", "how_h": "How it works", "gc_h": "In Garmin Connect", "dev_h": "Compatible watches", "new_h": "What's new in version",
        "how": ["Pick a mode, enter the temperature (or skip with BACK) and press START as you go in.", "During a phase UP/DOWN cycles four data screens; START ends the phase, BACK twice the session.", "After you leave the app measures your heart rate one minute later, asks how you feel and saves the activity."],
        "gc": ["“Cold plunge” and “Sauna” activities with a map, heart rate and calories.", "App fields: temperatures, water type, lowest HR, settle time, feeling, HRV, Body Battery before/after.", "HRV, breathing and stress charts; weather with cold plunges."],
        "caps": [("cold", "Cold plunge"), ("sauna", "Sauna"), ("round", "Session"), ("page_time", "TIME"), ("page_sofar", "SESSION"), ("page_body", "BODY"), ("sum_save", "Summary"), ("stats", "Stats")],
        "safe": "The app is a timer and a log – it does not replace good judgement or a second person by the water.", "store": "Connect IQ Store: search for “Brrn”", "get": "Get it on Connect IQ Store", "thanks_h": "Say thanks with a coffee", "thanks": "If you like this app and want to say thanks, you can buy me a coffee:"},
}
def brochure(lang):
    t = F[lang]; b = BX[lang]; W, H = A4; M = 40; c = rl_canvas.Canvas(P + b["file"], pagesize=A4); c.setTitle(f"Brrn {VER}"); c.setAuthor("Hubert Kapuściński")
    INK = HexColor("#F0F2F6"); GR = HexColor("#9AA0AA"); ICEc = HexColor("#55AAFF"); HEATc = HexColor("#FFAA00"); BGc = HexColor("#0C0E12"); CARD = HexColor("#171A20")
    def para(x, y, text, w, font="BR", size=10, color=INK, lead=None):
        lead = lead or size * 1.4; c.setFont(font, size); c.setFillColor(color)
        for ln in simpleSplit(text, font, size, w): c.drawString(x, y, ln); y -= lead
        return y
    def bg():
        c.setFillColor(BGc); c.rect(0, 0, W, H, stroke=0, fill=1)
        c.setFillColor(ICEc); c.rect(0, 0, W / 2, 6, stroke=0, fill=1); c.setFillColor(HEATc); c.rect(W / 2, 0, W / 2, 6, stroke=0, fill=1)
        c.setFont("BM", 8); c.setFillColor(GR); c.drawString(M, 18, f"Brrn {VER} · © 2026 Hubert Kapuściński"); c.drawRightString(W - M, 18, b["store"]); sw = c.stringWidth(b["store"], "BM", 8); c.linkURL(STORE[lang], (W - M - sw, 14, W - M, 26), relative=0)
    def watch(key, x, y, s):                                   # framed watch on the dark page
        im = scr(lang, key, size=int(s * 3)); c.drawImage(ImageReader(im), x, y - s, width=s, height=s)
    # ---- page 1
    bg(); ic = 64; c.drawImage(ImageReader(ICON), M, H - M - ic, width=ic, height=ic, mask="auto")
    c.setFont("BB", 50); c.setFillColor(INK); c.drawString(M + ic + 14, H - M - ic + 14, "Brrn")
    y = para(M, H - M - ic - 26, t["tag"], W - 2 * M, "BR", 17, GR) - 2
    y = para(M, y, t["short"], W - 2 * M, "BR", 11.5, INK) - 10
    s = (W - 2 * M - 20) / 3
    for i, k in enumerate(("cold", "sauna", "round")): watch(k, M + i * (s + 10), y, s)
    y -= s + 22
    colw = (W - 2 * M - 48) / 2; half = (len(t["features"]) + 1) // 2
    need = max(sum(len(simpleSplit(f, "BR", 10, colw - 14)) * 13.5 + 6 for f in t["features"][col * half:(col + 1) * half]) for col in range(2))
    c.setFillColor(CARD); c.roundRect(M, y - need - 22, W - 2 * M, need + 28, 10, stroke=0, fill=1)
    yy = y - 16
    cta_y = y - need - 50
    bh = 48; bw = bh * BADGE.width / BADGE.height; bx = (W - bw) / 2; byy = cta_y - 56
    c.drawImage(ImageReader(BADGE), bx, byy, width=bw, height=bh, mask="auto")
    c.linkURL(STORE[lang], (bx, byy, bx + bw, byy + bh), relative=0)
    # support: text and two linked buttons
    def thanks(y):
        c.setFont("BB", 13); c.setFillColor(INK); c.drawCentredString(W / 2, y, b["thanks_h"])
        c.setFont("BR", 9.6); c.setFillColor(GR); c.drawCentredString(W / 2, y - 17, b["thanks"])
        by = y - 62; bh = 30
        buttons = (("PayPal", "https://www.paypal.com/paypalme/hbrtkp", HexColor("#2B6CB0"), INK), ("buycoffee.to", "https://buycoffee.to/hbrtkp", HEATc, BGc))
        total = sum(c.stringWidth(l, "BB", 13) + 34 for l, *_ in buttons) + 12 * (len(buttons) - 1); bx = (W - total) / 2
        for label, url, fill, ink in buttons:
            bw = c.stringWidth(label, "BB", 13) + 34
            c.setFillColor(fill); c.roundRect(bx, by, bw, bh, bh / 2, stroke=0, fill=1)
            # baseline placed so the letters' x-height and cap height sit on the button's centre line
            cap = pdfmetrics.getFont("BB").face.capHeight / 1000 * 13 if hasattr(pdfmetrics.getFont("BB").face, "capHeight") else 9.1
            c.setFillColor(ink); c.setFont("BB", 13); c.drawCentredString(bx + bw / 2, by + (bh - cap) / 2 + 0.5, label)
            c.linkURL(url, (bx, by, bx + bw, by + bh), relative=0)
            bx += bw + 12
    thanks(byy - 46)

    for col in range(2):
        cy = yy
        for f in t["features"][col * half:(col + 1) * half]:
            c.setFillColor(ICEc if col == 0 else HEATc); c.circle(M + 18 + col * (colw + 16) + 2, cy + 3.5, 2.6, stroke=0, fill=1)
            cy = para(M + 28 + col * (colw + 16), cy, f, colw - 14, "BR", 10, INK, 13.5) - 6
    c.showPage()
    # ---- page 2
    bg(); c.setFont("BB", 20); c.setFillColor(INK); c.drawString(M, H - M - 10, b["screens_h"])
    s = (W - 2 * M - 30) / 4; y = H - M - 26
    for i, (k, cap) in enumerate(b["caps"]):
        x = M + (i % 4) * (s + 10); yy = y - (i // 4) * (s + 22); watch(k, x, yy, s)
        c.setFont("BM", 8.5); c.setFillColor(GR); c.drawCentredString(x + s / 2, yy - s - 9, cap)
    y = y - 2 * (s + 22) - 14
    colw = (W - 2 * M - 20) / 2
    def section(x, y, head, items, color):
        c.setFont("BB", 13); c.setFillColor(color); c.drawString(x, y, head); y -= 18
        for it in items:
            c.setFillColor(color); c.circle(x + 3, y + 3.5, 2.4, stroke=0, fill=1); y = para(x + 12, y, it, colw - 12, "BR", 9.6, INK, 13) - 5
        return y
    yl = section(M, y, b["how_h"], b["how"], ICEc); yr = section(M + colw + 20, y, b["gc_h"], b["gc"], HEATc)
    y = min(yl, yr) - 8
    c.setFont("BB", 13); c.setFillColor(INK); c.drawString(M, y, f"{b['dev_h']} ({DEV})"); y -= 17
    for fam, models in FAMILIES:
        if lang == "en": models = models.replace("także w wersji Music", "also as Music"); fam = "Touch" if fam == "Dotykowe" else fam
        c.setFont("BB", 9.6); c.setFillColor(INK); c.drawString(M, y, fam)
        y = para(M + 70, y, models, W - 2 * M - 70, "BR", 9.6, GR, 12.5) - 2
    y -= 6
    # safety note
    y -= 6; c.setFillColor(CARD); c.roundRect(M, y - 26, W - 2 * M, 32, 8, stroke=0, fill=1)
    c.setFont("BR", 9); c.setFillColor(GR); c.drawCentredString(W / 2, y - 12, b["safe"])
    c.save()
for lang in ("pl", "en"): brochure(lang)
s = open(P + "README.md", encoding="utf-8").read()
s = s.replace("## Garmin IQ", "## Broszury\n- `Broszura_Brrn_PL.pdf`, `Brochure_Brrn_EN.pdf` – dwustronicowa broszura A4: funkcje, ekrany, działanie, Garmin Connect, zgodne zegarki, klikalne przyciski PayPal i buycoffee.to\n\n## Garmin IQ", 1)
open(P + "README.md", "w", encoding="utf-8").write(s)
print("brochures ok")
